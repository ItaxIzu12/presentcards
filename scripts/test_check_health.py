"""Tests for the monitoring rules in check_health.py. No Docker needed."""
import copy
import unittest

import check_health as h

HOST = "server.example.ts.net"
RUNNING = [{"Service": s, "State": "running", "Health": "healthy", "Publishers": []} for s in ("api", "db", "worker")]
RUNNING.append({"Service": "web", "State": "running", "Health": "healthy",
                "Publishers": [{"URL": "127.0.0.1", "PublishedPort": 8080}, {"URL": "", "PublishedPort": 0}]})
RUNNING.append({"Service": "migrate", "State": "exited", "ExitCode": 0, "Publishers": None})
EXPECTED = ["api", "db", "migrate", "web", "worker"]
GOOD = {"workerAge": 20, "overdue": 0, "failed": 0, "expired": 0}
DAY = 86400


class HealthRules(unittest.TestCase):
    def changed(self, service, **fields):
        containers = copy.deepcopy(RUNNING)
        next(c for c in containers if c["Service"] == service).update(fields)
        return containers

    def test_services(self):
        self.assertEqual(h.check_services(EXPECTED, RUNNING), {})
        self.assertIn("service-worker", h.check_services(EXPECTED, self.changed("worker", State="exited")))
        self.assertIn("service-api", h.check_services(EXPECTED, self.changed("api", Health="unhealthy")))
        self.assertEqual(h.check_services(EXPECTED, self.changed("api", Health="starting")), {})
        self.assertIn("service-public-web", h.check_services([*EXPECTED, "public-web"], RUNNING))
        self.assertIn("migrate", h.check_services(EXPECTED, self.changed("migrate", ExitCode=1)))

    def test_ports_open_to_the_network(self):
        self.assertEqual(h.check_ports(RUNNING), {})
        for address in ("0.0.0.0", "::"):
            self.assertIn("port-web", h.check_ports(self.changed("web", Publishers=[{"URL": address, "PublishedPort": 443}])))

    def test_only_the_cards_may_be_open_under_an_own_domain(self):
        def ports(service, *numbers):
            return [{"Service": service, "State": "running",
                     "Publishers": [{"URL": "192.0.2.10", "PublishedPort": n} for n in numbers]}]
        self.assertEqual(h.check_ports(ports("edge", 80, 443)), {})
        self.assertIn("port-edge", h.check_ports(ports("edge", 443, 2019)))
        self.assertIn("port-web", h.check_ports(ports("web", 443)))

    def test_worker_and_reminders(self):
        self.assertEqual(h.check_report(GOOD), {})
        self.assertIn("report", h.check_report(None))
        for age in (None, 301):
            self.assertIn("worker", h.check_report({**GOOD, "workerAge": age}))
        self.assertIn("overdue", h.check_report({**GOOD, "overdue": 2}))
        self.assertIn("failed", h.check_report({**GOOD, "expired": 1}))

    def test_management_on_any_other_public_port(self):
        def config(port, target, public=True):
            name = f"{HOST}:{port}"
            return {"Web": {name: {"Handlers": {"/": {"Proxy": target}}}}, "AllowFunnel": {name: public}}
        self.assertEqual(h.check_funnel({}), {})
        self.assertEqual(h.check_funnel(config(8443, "http://127.0.0.1:8083")), {})
        self.assertEqual(h.check_funnel(config(10000, "http://127.0.0.1:8080", False)), {})
        for target in ("http://127.0.0.1:8080", "http://localhost:8080/"):
            self.assertIn("funnel-10000", h.check_funnel(config(10000, target)))
        self.assertIn("funnel-10000", h.check_funnel({"Foreground": {"x": config(10000, "http://127.0.0.1:8080")}}))
        self.assertIn("funnel-10000", h.check_funnel(
            {"TCP": {"10000": {"TCPForward": "127.0.0.1:8080"}}, "AllowFunnel": {HOST + ":10000": True}}))

    def test_backup_age(self):
        now = 100 * DAY
        self.assertEqual(h.check_backup(now, now - DAY, now - 30 * DAY, "/media/backup"), ({}, []))
        problems, hints = h.check_backup(now, now - 2 * DAY, now - 41 * DAY, "")
        self.assertEqual((set(problems), len(hints)), ({"backup", "restore-test"}, 1))
        self.assertIn("backup", h.check_backup(now, None, None, "/media/backup")[0])

    def test_disk(self):
        self.assertEqual(h.check_disk(84), {})
        self.assertIn("disk", h.check_disk(85))

    def test_alert_only_for_lasting_problems_and_once(self):
        state, started, ended = h.transition({}, {"worker": "x"})
        self.assertEqual((started, ended), ([], []))
        state, started, ended = h.transition(state, {"worker": "x"})
        self.assertEqual((started, ended), (["worker"], []))
        state, started, ended = h.transition(state, {"worker": "x"})
        self.assertEqual((started, ended), ([], []))
        state, started, ended = h.transition(state, {})
        self.assertEqual((started, ended), ([], ["worker"]))
        self.assertEqual(h.transition(state, {})[1:], ([], []))

    def test_output_of_both_compose_versions(self):
        self.assertEqual(h.parse_containers('{"Service":"a"}\n{"Service":"b"}\n'), [{"Service": "a"}, {"Service": "b"}])
        self.assertEqual(h.parse_containers('[{"Service":"a"}]'), [{"Service": "a"}])
        self.assertEqual(h.parse_containers(""), [])


if __name__ == "__main__":
    unittest.main()
