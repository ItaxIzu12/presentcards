"""Read-only deployment probes: no credentials or real user data required.

Calls protected mutation routes anonymously; they MUST reject the requests.
"""
import json
import sys
from http.cookies import SimpleCookie
from urllib.error import HTTPError
from urllib.request import Request, build_opener, HTTPRedirectHandler


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def check(host, management='http://127.0.0.1:8080', cards='http://127.0.0.1:8083'):
    opener = build_opener(NoRedirect())

    def request(base, path, body=None, headers=None):
        defaults = {'Host': host if base == management else host + ':8443',
                    'X-Forwarded-Proto': 'https'}
        defaults.update(headers or {})
        payload = None if body is None else json.dumps(body).encode()
        if payload is not None:
            defaults['Content-Type'] = 'application/json'
        try:
            response = opener.open(Request(base + path, data=payload, headers=defaults), timeout=15)
        except HTTPError as error:
            response = error
        with response:
            return response.status, response.read(), response.headers

    status, body, headers = request(management, '/api/state')
    assert status == 200, f'Anmeldedienst nicht bereit: HTTP {status}'
    state = json.loads(body)
    assert state.get('user') == '' and state.get('people') == [], 'Daten ohne Anmeldung sichtbar!'
    assert state.get('publicCardOrigin') == '', 'Unerwartete anonyme Antwort.'
    assert 'no-store' in headers.get('Cache-Control', ''), 'Cache-Schutz fehlt.'
    cookies = SimpleCookie()
    for value in headers.get_all('Set-Cookie', []):
        cookies.load(value)
    assert cookies and all(c['secure'] for c in cookies.values()), 'Sichere Cookies fehlen.'
    auth_headers = {'Origin': 'https://' + host, 'X-CSRFToken': state['csrf'],
                    'Cookie': '; '.join(f'{c.key}={c.value}' for c in cookies.values())}
    for op in ('save', 'delete', 'revoke', 'device', 'sync', 'disable', 'logout'):
        status, _, _ = request(management, '/api/' + op, {}, auth_headers)
        assert status == 401, f'/api/{op} ist nicht durch Anmeldung geschützt: HTTP {status}'
    assert request(management, '/api/login', {})[0] == 403, 'Anmeldung ohne CSRF-Schutz!'
    assert request(management, '/api/login', {}, {**auth_headers, 'Origin': 'https://unrelated.example'})[0] == 403, 'Fremder Ursprung akzeptiert!'
    status, body, _ = request(cards, '/')
    assert status == 200 and b'data-public-card="true"' in body, 'Kartenoberfläche nicht bereit.'
    for op in ('state', 'login', 'save', 'delete', 'revoke', 'device', 'sync', 'disable', 'logout'):
        for data in (None, {}):
            assert request(cards, '/api/' + op, data)[0] == 404, 'Verwaltungsroute im Karten-Dienst: ' + op
    print('HTTP-Prüfung bestanden: keine Geburtstagsdaten ohne Anmeldung, CSRF aktiv, Familienkarten getrennt.')


if __name__ == '__main__':
    check(*sys.argv[1:])
