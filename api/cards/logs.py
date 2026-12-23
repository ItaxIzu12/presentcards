"""Log failed requests without personal data.

With DEBUG off Django reports server errors only by e-mail to ADMINS, and there
are none: a crash left no trace at all. Its own messages would contain paths,
host names and exception texts, and database errors can quote row values. So
only the time, a known path, the status and the place in the code are written.
Never the address of the visitor, headers, bodies or exception messages.
"""
import logging
import re
import traceback

METHODS = {"GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"}


def place(tb):
    """The last line of our own code in a traceback, or its last line."""
    frames = traceback.extract_tb(tb)
    own = [f for f in frames if "site-packages" not in f.filename and "/lib/python" not in f.filename]
    last = (own or frames or [None])[-1]
    return f"{last.filename.rsplit('/', 1)[-1]}:{last.lineno}" if last else "?"


class RequestFormatter(logging.Formatter):
    def format(self, record):
        parts = [self.formatTime(record), record.levelname, record.name]
        request = getattr(record, "request", None)
        if request is not None:
            method, path = getattr(request, "method", ""), getattr(request, "path", "")
            parts.append(method if method in METHODS else "?")
            # Anyone can put anything into a URL: only write what looks like ours.
            parts.append(path if re.fullmatch(r"/api/[a-z/-]{1,30}", path) else "(other path)")
        if hasattr(record, "status_code"):
            parts.append(str(record.status_code))
        if record.exc_info and record.exc_info[0]:
            parts += [record.exc_info[0].__name__, "at", place(record.exc_info[2])]
        return " ".join(parts)


CONFIG = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "plain": {"format": "%(asctime)s %(levelname)s %(message)s"},
        "request": {"()": "cards.logs.RequestFormatter"},
    },
    "handlers": {
        "plain": {"class": "logging.StreamHandler", "formatter": "plain"},
        "request": {"class": "logging.StreamHandler", "formatter": "request"},
    },
    "root": {"handlers": ["plain"], "level": "WARNING"},
    "loggers": {
        "sealday": {"level": "INFO"},
        "django": {"handlers": ["request"], "level": "WARNING", "propagate": False},
    },
}
