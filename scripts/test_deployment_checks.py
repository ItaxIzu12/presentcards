"""Regression tests: refuse deployment configurations exposing private routes."""
import copy
import json
from pathlib import Path
import subprocess
import sys
import unittest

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


if __name__ == "__main__":
    unittest.main()
