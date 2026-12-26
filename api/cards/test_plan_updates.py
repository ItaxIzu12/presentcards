"""Switched on once, reminders follow every later change by themselves. Push is simulated."""
from unittest.mock import Mock, patch

from .models import Device, Occasion, Person
from .test_occasions import Base
from .test_reliability import ENV, ReliabilityTests, berlin, failure


@patch.dict("os.environ", ENV)
class PlanTests(Base):
    """The device signs up once in setUp and is never touched again."""

    def setUp(self):
        super().setUp()
        self.device.keys["sw"] = 3
        self.device.save()

    def person_data(self, **changes):
        return {**dict(name="Lena", day=15, month=3, zone="Europe/Berlin", theme="jade", rotation="fixed",
                       headline="", message=""), **changes}

    def save(self, t, person=None, **changes):
        data = self.person_data(**changes)
        if person:
            data["id"] = person.pk
        with patch("cards.views.now", return_value=t), patch("cards.occasions.now", return_value=t):
            return self.client.post("/api/save", data, content_type="application/json", secure=True)

    def occasion_call(self, t, op="save", **data):
        with patch("cards.views.now", return_value=t), patch("cards.occasions.now", return_value=t):
            response = self.client.post("/api/occasions/" + op, data, content_type="application/json", secure=True)
        self.assertEqual(response.status_code, 200, response.content)
        return response

    def next(self, t):
        return self.api("push-status", t).json()["next"]

    # New entries

    def test_new_people_and_occasions_are_planned_without_signing_up_again(self):
        t = berlin(2027, 3, 1, 12)
        self.assertEqual(self.next(t)["at"], "2027-03-15T06:00:00+00:00")
        self.assertEqual(self.save(t, name="Ben", day=5, month=3, early=3).status_code, 200)
        ben = Person.objects.get(name="Ben")
        self.assertEqual((self.next(t)["person"], self.next(t)["kind"]), (ben.pk, "early"))
        self.occasion_call(t, kind="nameday", person=ben.pk, day=3, month=3)
        self.occasion_call(t, kind="custom", label="Umzug", zone="Europe/Berlin", recipient="Team", day=4, month=3)
        pushes = [self.run_at(berlin(2027, 3, day, 7)).call_count for day in (2, 3, 4, 5, 6)]
        self.assertEqual(pushes, [1, 1, 1, 1, 0])
        self.assertEqual(Device.objects.get().pk, self.device.pk)

    def test_added_today_after_others_were_sent(self):
        self.assertEqual(self.run_at(berlin(2027, 3, 15, 7)).call_count, 1)
        t = berlin(2027, 3, 15, 10)
        self.save(t, name="Ben")
        self.occasion_call(t, kind="custom", label="Umzug", person=self.person.pk, day=15, month=3)
        self.assertEqual(self.run_at(berlin(2027, 3, 15, 10, 1)).call_count, 2)
        self.assertEqual(self.run_at(berlin(2027, 3, 15, 10, 2)).call_count, 0)

    # Changed entries

    def test_changed_dates_move_the_reminder(self):
        t = berlin(2027, 3, 1, 12)
        self.save(t, self.person, day=20)
        self.occasion_call(t, id=self.occasion.pk, kind="wedding", person=self.person.pk, day=21, month=3)
        self.assertEqual(self.next(t)["at"], "2027-03-20T06:00:00+00:00")
        self.assertEqual([self.run_at(berlin(2027, 3, day, 7)).call_count for day in (15, 20, 21)], [0, 1, 1])
        self.assertEqual(self.run_at(berlin(2027, 6, 12, 7)).call_count, 0)

    def test_a_date_changed_and_changed_back_is_not_reminded_twice(self):
        self.assertEqual(self.run_at(berlin(2027, 3, 15, 7)).call_count, 1)
        self.save(berlin(2027, 3, 15, 9), self.person, day=16)
        self.save(berlin(2027, 3, 15, 9, 1), self.person, day=15)
        self.assertEqual(self.run_at(berlin(2027, 3, 15, 9, 2)).call_count, 0)
        # The other date would still have been a new one.
        self.save(berlin(2027, 3, 15, 9, 3), self.person, day=16)
        self.assertEqual(self.run_at(berlin(2027, 3, 16, 7)).call_count, 1)

    def test_the_same_for_occasions(self):
        change = dict(id=self.occasion.pk, person=self.person.pk, month=6)
        self.assertEqual(self.run_at(berlin(2027, 6, 12, 7)).call_count, 1)
        self.occasion_call(berlin(2027, 6, 12, 9), kind="wedding", day=13, **change)
        self.occasion_call(berlin(2027, 6, 12, 9, 1), kind="wedding", day=12, **change)
        self.assertEqual(self.run_at(berlin(2027, 6, 12, 9, 2)).call_count, 0)
        # Another kind on the same day is no reason to remind again either.
        self.occasion_call(berlin(2027, 6, 12, 9, 3), kind="nameday", day=12, **change)
        self.assertEqual(self.run_at(berlin(2027, 6, 12, 9, 4)).call_count, 0)

    def test_the_same_for_the_early_reminder(self):
        self.save(berlin(2027, 3, 1), self.person, early=7)
        self.assertEqual(self.run_at(berlin(2027, 3, 8, 7)).call_count, 1)
        self.save(berlin(2027, 3, 8, 9), self.person, early=3)
        self.save(berlin(2027, 3, 8, 9, 1), self.person, early=7)
        self.assertEqual(self.run_at(berlin(2027, 3, 8, 9, 2)).call_count, 0)

    def test_a_refused_change_leaves_the_history_alone(self):
        self.run_at(berlin(2027, 3, 15, 7))
        response = self.save(berlin(2027, 3, 15, 9), self.person, day=16, theme="nope")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(self.run_at(berlin(2027, 3, 15, 9, 1)).call_count, 0)

    def test_name_text_and_zone_do_not_repeat_it(self):
        self.run_at(berlin(2027, 3, 15, 7))
        self.save(berlin(2027, 3, 15, 9), self.person, name="Lena Maria", message="Hallo")
        self.save(berlin(2027, 3, 15, 9, 1), self.person, zone="Europe/London")
        self.assertEqual(self.run_at(berlin(2027, 3, 15, 9, 2)).call_count, 0)

    def test_what_was_sent_for_an_old_date_hides_nothing_of_the_new_one(self):
        self.run_at(berlin(2027, 3, 15, 7))
        self.save(berlin(2027, 3, 15, 9), self.person, day=16)
        self.run_at(berlin(2027, 3, 16, 7), Mock(side_effect=failure(400)))
        state = self.save(berlin(2027, 3, 16, 9), self.person, day=16).json()
        self.assertEqual(state["people"][0]["reminder"]["status"], "failed")
        missed = self.api("push-status", berlin(2027, 3, 17, 9)).json()["missed"]
        self.assertEqual([m["date"] for m in missed], ["2027-03-16"])

    def test_around_new_year_too(self):
        self.save(berlin(2026, 12, 1), self.person, day=31, month=12)
        self.assertEqual(self.run_at(berlin(2026, 12, 31, 7)).call_count, 1)
        self.save(berlin(2026, 12, 31, 9), self.person, day=5, month=1)
        self.save(berlin(2026, 12, 31, 9, 1), self.person, day=31, month=12)
        self.assertEqual(self.run_at(berlin(2026, 12, 31, 9, 2)).call_count, 0)
        self.assertEqual(self.run_at(berlin(2027, 12, 31, 7)).call_count, 1)

    # Deleted and switched off

    def test_deleted_entries_are_silent(self):
        t = berlin(2027, 3, 1, 12)
        self.save(t, self.person, early=7)
        self.save(t, name="Ben", day=16)
        self.occasion_call(t, "delete", id=self.occasion.pk)
        with patch("cards.views.now", return_value=t):
            self.client.post("/api/delete", {"id": self.person.pk}, content_type="application/json", secure=True)
        self.assertEqual([self.run_at(berlin(2027, *day, 7)).call_count for day in ((3, 8), (3, 15), (3, 16), (6, 12))],
                         [0, 0, 1, 0])

    def test_early_reminder_switched_off_leaves_the_birthday(self):
        self.save(berlin(2027, 3, 1), self.person, early=7)
        self.save(berlin(2027, 3, 2), self.person, early=0)
        self.assertEqual([self.run_at(berlin(2027, 3, day, 7)).call_count for day in (8, 15)], [0, 1])

    # Global settings

    def test_a_new_hour_only_moves_what_is_still_ahead(self):
        self.save(berlin(2027, 3, 1), name="Ben", early=7, day=22)
        self.occasion_call(berlin(2027, 3, 1), kind="nameday", person=self.person.pk, day=15, month=3)
        # Birthday, name day and the early reminder for Ben.
        self.assertEqual(self.run_at(berlin(2027, 3, 15, 7)).call_count, 3)
        for hour in (9, 12, 20):
            self.api("device", berlin(2027, 3, 15, 8), **self.settings(hour), sw=3)
            self.assertEqual(self.run_at(berlin(2027, 3, 15, hour)).call_count, 0, hour)
        self.save(berlin(2027, 3, 15, 19), name="Neu")
        self.assertEqual(self.run_at(berlin(2027, 3, 15, 20)).call_count, 1)
        self.assertEqual(self.run_at(berlin(2027, 3, 22, 7)).call_count, 0)
        self.assertEqual(self.run_at(berlin(2027, 3, 22, 20)).call_count, 1)

    def test_saving_settings_without_the_version_keeps_occasions(self):
        # The service worker may take too long to answer.
        self.api("device", berlin(2027, 6, 1), **self.settings(9))
        self.assertTrue(self.api("push-status", berlin(2027, 6, 1)).json()["occasionsReady"])
        self.assertEqual(self.run_at(berlin(2027, 6, 12, 9)).call_count, 1)

    def test_switched_off_and_on_again_repeats_nothing(self):
        self.save(berlin(2027, 3, 1), name="Ben", early=7, day=22)
        self.occasion_call(berlin(2027, 3, 1), kind="nameday", person=self.person.pk, day=15, month=3)
        self.assertEqual(self.run_at(berlin(2027, 3, 15, 7)).call_count, 3)
        t = berlin(2027, 3, 15, 9)
        self.api("disable", t)
        self.api("device", t, **self.settings(7), sw=3)
        self.assertEqual(self.run_at(berlin(2027, 3, 15, 9, 1)).call_count, 0)
        # Whoever is entered now is new and counts.
        self.save(berlin(2027, 3, 15, 9, 2), name="Neu")
        self.assertEqual(self.run_at(berlin(2027, 3, 15, 9, 3)).call_count, 1)

    def test_a_later_hour_chosen_right_after_signing_up_counts(self):
        Occasion.objects.create(person=self.person, kind="mothersday", day=9, month=5)
        self.api("disable", berlin(2027, 5, 1))
        t = berlin(2027, 5, 9, 14)
        self.api("device", t, **self.settings(8), sw=3)
        self.api("device", t, **self.settings(20), sw=3)
        self.assertEqual(self.next(t)["at"], "2027-05-09T18:00:00+00:00")
        self.assertEqual(self.run_at(berlin(2027, 5, 9, 20)).call_count, 1)


# The birthday tests themselves run in test_reliability.py.
for name in [n for n in dir(ReliabilityTests) if n.startswith("test_")]:
    setattr(PlanTests, name, None)
