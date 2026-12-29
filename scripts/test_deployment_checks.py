"""Regression tests: refuse deployment configurations exposing private routes."""
import copy
import json
from pathlib import Path
import subprocess
import sys
import unittest

import check_domain
import trust_proxy

SCRIPTS = Path(__file__).resolve().parent
HOST = "server.example.ts.net"


class DeploymentChecks(unittest.TestCase):
    def run_check(self, script, data, *args):
        return subprocess.run([sys.executable, str(SCRIPTS / script), *args],
                              input=json.dumps(data), text=True, capture_output=True)

    def serve(self):
        return {"Web": {HOST + ":443": {"Handlers": {"/": {"Proxy": "http://127.0.0.1:8080"}}}},
                "AllowFunnel": {}}

    def test_private_serve_is_required(self):
        self.assertEqual(self.run_check("check_tailscale_split.py", self.serve(), HOST).returncode, 0)
        self.assertNotEqual(self.run_check("check_tailscale_split.py", {}, HOST).returncode, 0)

    def test_public_management_is_refused(self):
        config = self.serve()
        config["AllowFunnel"][HOST + ":443"] = True
        self.assertNotEqual(self.run_check("check_tailscale_split.py", config, HOST).returncode, 0)

    def test_foreign_public_listener_is_not_overwritten(self):
        config = self.serve()
        config["Web"][HOST + ":8443"] = {"Handlers": {"/": {"Proxy": "http://127.0.0.1:8080"}}}
        self.assertNotEqual(self.run_check("check_tailscale_split.py", config, HOST).returncode, 0)

    def test_funnel_success_requires_both_route_and_permission(self):
        config = self.serve()
        config["AllowFunnel"][HOST + ":8443"] = True
        self.assertNotEqual(self.run_check("check_tailscale_split.py", config, HOST, "--enabled").returncode, 0)
        config["Web"][HOST + ":8443"] = {"Handlers": {"/": {"Proxy": "http://127.0.0.1:8083"}}}
        self.assertEqual(self.run_check("check_tailscale_split.py", config, HOST, "--enabled").returncode, 0)

    def test_public_login_requires_separate_public_family_endpoint(self):
        config = self.serve()
        self.assertNotEqual(self.run_check("check_tailscale_login.py", config, HOST).returncode, 0)
        config["Web"][HOST + ":8443"] = {"Handlers": {"/": {"Proxy": "http://127.0.0.1:8083"}}}
        config["AllowFunnel"][HOST + ":8443"] = True
        self.assertEqual(self.run_check("check_tailscale_login.py", config, HOST).returncode, 0)
        self.assertNotEqual(self.run_check("check_tailscale_login.py", config, HOST, "--enabled").returncode, 0)
        config["AllowFunnel"][HOST + ":443"] = True
        self.assertEqual(self.run_check("check_tailscale_login.py", config, HOST, "--enabled").returncode, 0)
        # The old, private-only setup must continue to refuse this opt-in state.
        self.assertNotEqual(self.run_check("check_tailscale_split.py", config, HOST).returncode, 0)

    def test_public_login_refuses_extra_paths_and_wrong_targets(self):
        config = self.serve()
        config["Web"][HOST + ":8443"] = {"Handlers": {"/": {"Proxy": "http://127.0.0.1:8083"}}}
        config["AllowFunnel"][HOST + ":8443"] = True
        for port in (443, 8443):
            bad = copy.deepcopy(config)
            bad["Web"][HOST + ":" + str(port)]["Handlers"]["/extra"] = {"Proxy": "http://127.0.0.1:9000"}
            self.assertNotEqual(self.run_check("check_tailscale_login.py", bad, HOST).returncode, 0)
            bad = copy.deepcopy(config)
            bad["Web"][HOST + ":" + str(port)]["Handlers"]["/"]["Proxy"] = "http://127.0.0.1:8000"
            self.assertNotEqual(self.run_check("check_tailscale_login.py", bad, HOST).returncode, 0)

    def test_compose_rejects_external_bindings_and_wrong_api(self):
        services = {name: {} for name in ("db", "worker", "migrate")}
        services.update({
            "api": {"environment": {"DJANGO_SETTINGS_MODULE": "private_settings"}},
            "public-api": {"environment": {"DJANGO_SETTINGS_MODULE": "public_settings"}},
            "web": {"ports": [{"host_ip": "127.0.0.1", "published": "8080", "target": 80}]},
            "public-web": {"ports": [{"host_ip": "127.0.0.1", "published": "8083", "target": 80}],
                           "volumes": [{"target": "/etc/caddy/Caddyfile", "source": "/app/web/Caddyfile.public", "read_only": True}]},
        })
        self.assertEqual(self.run_check("check_private_config.py", {"services": services}).returncode, 0)
        for mutate in (
            lambda s: s["web"]["ports"][0].update(host_ip="0.0.0.0"),
            lambda s: s["public-web"]["ports"][0].update(host_ip="0.0.0.0"),
            lambda s: s["api"].update(ports=[{"published": "8000"}]),
            lambda s: s["public-api"]["environment"].update(DJANGO_SETTINGS_MODULE="private_settings"),
            lambda s: s["public-web"].update(volumes=[]),
        ):
            bad = copy.deepcopy(services)
            mutate(bad)
            self.assertNotEqual(self.run_check("check_private_config.py", {"services": bad}).returncode, 0)

    def test_own_domain_shows_nothing_but_the_cards(self):
        services = {name: {} for name in ("db", "worker", "migrate")}
        services.update({
            "api": {"environment": {"DJANGO_SETTINGS_MODULE": "private_settings"}},
            "public-api": {"environment": {"DJANGO_SETTINGS_MODULE": "public_settings",
                                           "PUBLIC_CARD_ORIGIN": "https://karten.example.org",
                                           "PUBLIC_CARD_OLD_ORIGINS": f"https://{HOST}:8443"}},
            "web": {"ports": [{"host_ip": "127.0.0.1", "published": "8080", "target": 80}]},
            "public-web": {"ports": [{"host_ip": "127.0.0.1", "published": "8083", "target": 80}],
                           "volumes": [{"target": "/etc/caddy/Caddyfile", "source": "/app/web/Caddyfile.public", "read_only": True}]},
            "edge": {"environment": {"CARD_DOMAIN": "karten.example.org"},
                     "ports": [{"host_ip": "192.0.2.10", "published": str(n), "target": n} for n in (80, 443)],
                     "volumes": [{"target": "/etc/caddy/Caddyfile", "source": "/app/web/Caddyfile.domain", "read_only": True}]},
        })
        self.assertEqual(self.run_check("check_private_config.py", {"services": services}).returncode, 0)
        for mutate in (
            lambda s: s["edge"]["ports"].append({"host_ip": "192.0.2.10", "published": "8080", "target": 80}),
            lambda s: s["edge"]["volumes"][0].update(source="/app/web/Caddyfile"),
            lambda s: s["edge"].update(volumes=[]),
            lambda s: s["edge"]["environment"].update(CARD_DOMAIN=""),
            lambda s: s["edge"]["environment"].update(CARD_DOMAIN="andere.example.org"),
            lambda s: s["web"]["ports"][0].update(host_ip="192.0.2.10"),
        ):
            bad = copy.deepcopy(services)
            mutate(bad)
            self.assertNotEqual(self.run_check("check_private_config.py", {"services": bad}).returncode, 0)

    def test_web_servers_wait_for_the_whole_request(self):
        # Six stalled uploads once blocked the app for everyone. Tried out in
        # check_slow_requests.py; this covers every web server.
        root = SCRIPTS.parent
        files = {name: (root / name).read_text() for name in
                 ("web/Caddyfile", "web/Caddyfile.public", "staging/Caddyfile", "TAILSCALE-HOSTING-ANLEITUNG.md")}
        for name, text in files.items():
            proxies = text.count("api:8000 {")
            self.assertTrue(proxies, name)
            self.assertEqual(text.count("request_buffers 32KB"), proxies, name)
            self.assertIn("max_size 16KB", text, name)

    def test_older_private_web_server_is_converted_once(self):
        old = ("http://localhost {\n    handle /api/* {\n        reverse_proxy api:8000 {\n"
               "            header_up X-Real-IP {remote_host}\n        }\n    }\n}\n")
        new = trust_proxy.convert(old)
        self.assertEqual(new.count("request_buffers 32KB"), 1)
        self.assertEqual(new.count("max_size 16KB"), 1)
        self.assertEqual(trust_proxy.convert(new), new)
        # Installed with the visitor's address, but before this.
        before = new.replace("            request_buffers 32KB\n", "")
        self.assertEqual(trust_proxy.convert(before), new)

    def test_domain_check_knows_unreachable_addresses(self):
        for addresses, problems in ((["8.8.8.8"], 0), (["192.168.1.20"], 1), (["100.64.1.2"], 1),
                                    (["2001:4860:4860::8888"], 1), (["8.8.8.8", "2001:4860:4860::8888"], 0)):
            self.assertEqual(len(check_domain.judge_addresses(addresses)[0]), problems, addresses)

    def staging(self):
        app = {"environment": {"DJANGO_SETTINGS_MODULE": "staging_settings"}}
        services = {name: copy.deepcopy(app) for name in ("migrate", "api", "worker")}
        services.update({
            "db": {},
            "public-api": {"environment": {"DJANGO_SETTINGS_MODULE": "public_settings"}},
            "web": {"ports": [{"host_ip": "127.0.0.1", "published": "8090", "target": 80}]},
            "public-web": {"ports": [{"host_ip": "127.0.0.1", "published": "8091", "target": 80}]},
        })
        return {"name": "sealday-staging", "services": services,
                "volumes": {"database": {"name": "sealday-staging_database"}}}

    def test_staging_never_shares_anything_with_the_live_installation(self):
        self.assertEqual(self.run_check("check_staging_config.py", self.staging()).returncode, 0)
        for mutate in (
            lambda c: c.update(name="presentcards"),
            lambda c: c["volumes"]["database"].update(name="presentcards_database"),
            lambda c: c["volumes"]["database"].update(external=True),
            lambda c: c["services"]["web"]["ports"][0].update(published="8080"),
            lambda c: c["services"]["web"]["ports"][0].update(host_ip="0.0.0.0"),
            lambda c: c["services"]["db"].update(ports=[{"published": "5432", "target": 5432}]),
            lambda c: c["services"]["api"]["environment"].update(DJANGO_SETTINGS_MODULE="settings"),
        ):
            bad = self.staging()
            mutate(bad)
            self.assertNotEqual(self.run_check("check_staging_config.py", bad).returncode, 0)

    def test_staging_is_public_only_on_request_and_only_on_its_port(self):
        def check(config, mode):
            return self.run_check("check_staging_serve.py", config, HOST, mode).returncode

        def add(config, port, target, funnel=False):
            config["Web"][f"{HOST}:{port}"] = {"Handlers": {"/": {"Proxy": f"http://127.0.0.1:{target}"}}}
            if funnel:
                config["AllowFunnel"][f"{HOST}:{port}"] = True
        config = self.serve()
        self.assertEqual(check(config, "before"), 0)
        self.assertNotEqual(check(config, "private"), 0)
        add(config, 9443, 8090)
        add(config, 9444, 8091)
        self.assertEqual(check(config, "private"), 0)
        self.assertNotEqual(check(config, "public"), 0)
        # Another service on port 10000 is left alone, but never replaced.
        other = copy.deepcopy(config)
        add(other, 10000, 3000, funnel=True)
        self.assertEqual(check(other, "private"), 0)
        self.assertNotEqual(check(other, "before"), 0)
        public = copy.deepcopy(config)
        add(public, 10000, 8090, funnel=True)
        self.assertEqual(check(public, "public"), 0)
        self.assertEqual(check(public, "before"), 0)
        self.assertNotEqual(check(public, "private"), 0)
        # The checks of the live installation accept the extra addresses.
        self.assertEqual(self.run_check("check_tailscale_split.py", public, HOST).returncode, 0)
        live = copy.deepcopy(config)
        add(live, 9443, 8080)
        self.assertNotEqual(check(live, "before"), 0)
        config["AllowFunnel"][HOST + ":9443"] = True
        for mode in ("before", "private", "public"):
            self.assertNotEqual(check(config, mode), 0)


if __name__ == "__main__":
    unittest.main()
