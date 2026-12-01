from django.test import TestCase
from django.contrib.auth.models import User

from .models import Profile, Instrument, Genre
from .matching import calculate_match_score, get_matches


class MatchingTests(TestCase):
    def setUp(self):
        self.user1 = User.objects.create_user(
            username="test_musician1",
            password="TestPassword123"
        )

        self.user2 = User.objects.create_user(
            username="test_musician2",
            password="TestPassword123"
        )

        self.profile1, _ = Profile.objects.get_or_create(
            user=self.user1
        )

        self.profile2, _ = Profile.objects.get_or_create(
            user=self.user2
        )

        self.guitar, _ = Instrument.objects.get_or_create(
            name="Electric Guitar"
        )

        self.drums, _ = Instrument.objects.get_or_create(
            name="Drums"
        )

        self.rock, _ = Genre.objects.get_or_create(
            name="Rock"
        )

        self.profile1.instruments.add(self.guitar)
        self.profile1.looking_for.add(self.drums)
        self.profile1.genres.add(self.rock)

        self.profile2.instruments.add(self.drums)
        self.profile2.looking_for.add(self.guitar)
        self.profile2.genres.add(self.rock)

        for profile in [self.profile1, self.profile2]:
            profile.city = "Gainesville"
            profile.state = "Florida"
            profile.experience_level = "intermediate"
            profile.is_active = True
            profile.save()

    def test_perfect_match(self):
        score = calculate_match_score(
            self.profile1,
            self.profile2
        )

        self.assertEqual(score, 100.0)

    def test_partial_instrument_match(self):
        bass, _ = Instrument.objects.get_or_create(
            name="Bass"
        )

        self.profile1.looking_for.add(bass)

        score = calculate_match_score(
            self.profile1,
            self.profile2
        )

        self.assertEqual(score, 85.0)

    def test_different_location(self):
        self.profile2.city = "Atlanta"
        self.profile2.state = "Georgia"
        self.profile2.save()

        score = calculate_match_score(
            self.profile1,
            self.profile2
        )

        self.assertEqual(score, 85.0)

    def test_same_state_different_city(self):
        self.profile2.city = "Miami"
        self.profile2.save()

        score = calculate_match_score(
            self.profile1,
            self.profile2
        )

        self.assertEqual(score, 90.0)

    def test_no_shared_genres(self):
        self.profile2.genres.clear()

        score = calculate_match_score(
            self.profile1,
            self.profile2
        )

        self.assertEqual(score, 75.0)

    def test_no_mutual_match(self):
        self.profile2.looking_for.clear()

        score = calculate_match_score(
            self.profile1,
            self.profile2
        )

        self.assertEqual(score, 75.0)

    def test_exclude_current_user(self):
        matches = get_matches(self.profile1)

        for match in matches:
            self.assertNotEqual(
                match["profile"].id,
                self.profile1.id
            )

        self.assertEqual(len(matches), 1)

    def test_exclude_inactive_profile(self):
        self.profile2.is_active = False
        self.profile2.save()

        matches = get_matches(self.profile1)

        self.assertEqual(len(matches), 0)

    def test_exclude_inactive_user(self):
        self.user2.is_active = False
        self.user2.save()

        matches = get_matches(self.profile1)

        self.assertEqual(len(matches), 0)

    def test_matching_order(self):
        user3 = User.objects.create_user(
            username="test_musician3",
            password="TestPassword123"
        )

        profile3, _ = Profile.objects.get_or_create(
            user=user3
        )

        profile3.is_active = True
        profile3.save()

        matches = get_matches(self.profile1)

        self.assertEqual(len(matches), 2)

        self.assertEqual(
            matches[0]["profile"],
            self.profile2
        )

        self.assertGreater(
            matches[0]["match_score"],
            matches[1]["match_score"]
        )

    def test_different_experience(self):
        self.profile2.experience_level = next(
            value for value, _ in Profile.EXPERIENCE_LEVELS
            if value != self.profile1.experience_level
        )

        self.profile2.save()

        score = calculate_match_score(
            self.profile1,
            self.profile2
        )

        self.assertEqual(score, 95.0)

    def test_zero_compatibility(self):
        self.profile2.instruments.clear()
        self.profile2.genres.clear()
        self.profile2.looking_for.clear()

        self.profile2.city = "Atlanta"
        self.profile2.state = "Georgia"

        self.profile2.experience_level = next(
            value for value, _ in Profile.EXPERIENCE_LEVELS
            if value != self.profile1.experience_level
        )

        self.profile2.save()

        score = calculate_match_score(
            self.profile1,
            self.profile2
        )

        self.assertEqual(score, 0.0)