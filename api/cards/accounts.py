"""Superuser-only account management. No birthdays or stored password hashes are returned."""
import json
import logging
from django.contrib import auth
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.contrib.sessions.models import Session
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET, require_POST
from django.views.decorators.debug import sensitive_post_parameters, sensitive_variables
from . import features, invites
from .limit import confirm_exceeded
from .models import Device, Invite, Release


def denied(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Bitte erneut anmelden.'}, status=401)
    if not request.user.is_active or not request.user.is_superuser:
        return JsonResponse({'error': 'Nur Administratoren haben hier Zugriff.'}, status=403)


def listing():
    released = {}
    for owner, feature in Release.objects.values_list('owner', 'feature'):
        released.setdefault(owner, []).append(feature)
    return JsonResponse({
        'users': [dict(id=u.pk, username=u.username, active=u.is_active,
                       protected=u.is_staff or u.is_superuser,
                       lastLogin=u.last_login.isoformat() if u.last_login else None,
                       features=sorted(released.get(u.pk, [])))
                  for u in User.objects.order_by('username')],
        # Open ones only. The links themselves are not stored.
        'invites': [dict(id=i.pk, expires=i.expires.isoformat(), by=i.created_by.username if i.created_by else '')
                    for i in invites.usable().select_related('created_by').order_by('expires')]})


@never_cache
@require_GET
def users(request):
    return denied(request) or listing()


def end_sessions(user, keep=None):
    # Sessions have no foreign key to the account. Expired ones count as well:
    # their rows stay in the table until someone clears them.
    for session in Session.objects.iterator():
        if (session.session_key != keep
                and str(session.get_decoded().get('_auth_user_id')) == str(user.pk)):
            session.delete()


def invalidate_sessions(user):
    # Delete server-side sessions too, so unblocking never revives old sessions.
    end_sessions(user)
    Device.objects.filter(owner=user).delete()


def erase(user):
    """Delete an account and every row that belongs to it. Call in a transaction.

    The used invite would survive with an empty reference and still show when
    this person joined, so it goes too, and so do links this person handed out
    that nobody has used yet. Anonymous totals per theme stay.
    """
    end_sessions(user)
    Invite.objects.filter(created_by=user, used__isnull=True).delete()
    Invite.objects.filter(used_by=user).delete()
    user.delete()


@never_cache
@require_POST
@sensitive_post_parameters()
@sensitive_variables('data', 'password', 'confirmation')
def change(request, operation):
    failure = denied(request)
    if failure:
        return failure
    if operation not in ('create', 'status', 'password', 'delete', 'invite', 'invite-revoke', 'feature'):
        return JsonResponse({'error': 'Nicht gefunden.'}, status=404)
    try:
        if request.content_type != 'application/json':
            return JsonResponse({'error': 'JSON erforderlich.'}, status=415)
        data = json.loads(request.body)
        if not isinstance(data, dict):
            raise ValueError
        confirmation = data.get('adminPassword')
        if not isinstance(confirmation, str) or not 1 <= len(confirmation) <= 256:
            raise ValueError
        refusal = confirm_exceeded(request.user)
        if refusal:
            return refusal
        verified = auth.authenticate(request, username=request.user.username, password=confirmation)
        if not verified or not verified.is_superuser:
            return JsonResponse({'error': 'Dein Administratorpasswort stimmt nicht.'}, status=403)
        if operation == 'invite':
            if set(data) != {'adminPassword'}:
                raise ValueError
            invite, code = invites.create(request.user)
            logging.warning('Account management: actor=%s operation=invite target=%s', request.user.pk, invite.pk)
            return JsonResponse({'invite': code, 'expires': invite.expires.isoformat()})
        if operation == 'invite-revoke':
            if set(data) != {'id', 'adminPassword'} or type(data['id']) is not int:
                raise ValueError
            if not Invite.objects.filter(pk=data['id'], used__isnull=True).delete()[0]:
                return JsonResponse({'error': 'Diese Einladung ist schon benutzt oder zurückgezogen.'}, status=404)
            logging.warning('Account management: actor=%s operation=%s target=%s', request.user.pk, operation, data['id'])
            return listing()
        with transaction.atomic():
            if operation == 'create':
                if set(data) - {'username', 'password', 'adminPassword'}:
                    raise ValueError
                username = data.get('username')
                if not isinstance(username, str) or not username.strip():
                    raise ValueError
                user = User(username=username.strip(), is_active=True, is_staff=False, is_superuser=False)
                user.full_clean(exclude=['password'])
            else:
                field = {'status': 'active', 'password': 'password', 'delete': 'confirm', 'feature': 'feature'}[operation]
                if set(data) - {'id', field, 'adminPassword'} - ({'on'} if operation == 'feature' else set()):
                    raise ValueError
                if type(data.get('id')) is not int:
                    raise ValueError
                user = User.objects.select_for_update().get(pk=data['id'])
                if user.pk == request.user.pk or user.is_staff or user.is_superuser:
                    return JsonResponse({'error': 'Administratorkonten sind hier vor Änderungen geschützt.'}, status=403)
            if operation == 'delete':
                # The typed username must match exactly: a second, deliberate
                # confirmation besides the admin password. Deleting removes the
                # account with all its birthdays and push devices; shared card
                # links stop working. It cannot be undone.
                if data.get('confirm') != user.username:
                    return JsonResponse({'error': 'Der eingegebene Benutzername stimmt nicht überein.'}, status=400)
                target = user.pk
                erase(user)
                logging.warning('Account management: actor=%s operation=delete target=%s', request.user.pk, target)
                return listing()
            if operation == 'feature':
                features.give(user, data.get('feature'), data.get('on'))
                logging.warning('Account management: actor=%s operation=feature target=%s', request.user.pk, user.pk)
                return listing()
            if operation in ('create', 'password'):
                password = data.get('password')
                if not isinstance(password, str) or not 12 <= len(password) <= 256:
                    return JsonResponse({'error': 'Das neue Passwort muss 12 bis 256 Zeichen lang sein.'}, status=400)
                validate_password(password, user=user)
                user.set_password(password)
            else:
                if type(data.get('active')) is not bool:
                    raise ValueError
                user.is_active = data['active']
            user.save()
            if operation == 'password' or not user.is_active:
                invalidate_sessions(user)
        logging.warning('Account management: actor=%s operation=%s target=%s active=%s',
                        request.user.pk, operation, user.pk, user.is_active)
        return listing()
    except ValidationError:
        return JsonResponse({'error': 'Benutzername bereits vergeben/ungültig oder Passwort zu einfach bzw. dem Benutzernamen zu ähnlich.'}, status=400)
    except IntegrityError:
        return JsonResponse({'error': 'Dieser Benutzername ist bereits vergeben.'}, status=409)
    except User.DoesNotExist:
        return JsonResponse({'error': 'Konto nicht gefunden. Bitte Liste aktualisieren.'}, status=404)
    except (ValueError, TypeError, KeyError, RecursionError):
        return JsonResponse({'error': 'Bitte Eingaben prüfen.'}, status=400)
