FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends tzdata && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY requirements.txt .
# The running app installs nothing, so the installer does not stay.
RUN pip install --no-cache-dir -r requirements.txt && pip uninstall -y --root-user-action=ignore pip
# Git checkouts with umask 077 must remain readable by the runtime user.
COPY --chown=10001:10001 . .
ENV DJANGO_SETTINGS_MODULE=settings PYTHONDONTWRITEBYTECODE=1
USER 10001
CMD ["gunicorn","--bind=0.0.0.0:8000","--workers=2","wsgi:application"]
