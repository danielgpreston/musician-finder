from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from .models import Profile

User = get_user_model()

LIST_URL = "/api/admin/profiles/"
LOGIN_URL = "/api/auth/login/"
DENIED = (status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN)


def toggle_url(user_id):
    return f"/api/admin/profiles/{user_id}/toggle/"


def delete_url(user_id):
    return f"/api/admin/users/{user_id}/"


def public_profile_url(user_id):
    return f"/api/profiles/{user_id}/"


class AdminTestCase(APITestCase):
    """Creates one staff user and one regular member, logged in as staff."""

    def setUp(self):
        self.staff = User.objects.create_user(
            "staffer", "staff@example.com", "staffpass123", is_staff=True
        )
        self.member = User.objects.create_user(
            "member", "member@example.com", "memberpass123"
        )
        self.member_profile = Profile.objects.get_or_create(user=self.member)[0]
        self.log_in_as(self.staff)

    def log_in_as(self, user):
        token, _ = Token.objects.get_or_create(user=user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")

    def admin_endpoints(self):
        return [
            ("get", LIST_URL),
            ("patch", toggle_url(self.member.id)),
            ("delete", delete_url(self.member.id)),
        ]


class AdminAccessTests(AdminTestCase):
    def test_anonymous_users_are_denied(self):
        self.client.credentials()
        for method, url in self.admin_endpoints():
            with self.subTest(method=method, url=url):
                res = getattr(self.client, method)(url)
                self.assertIn(res.status_code, DENIED)
        self.assertTrue(User.objects.filter(pk=self.member.pk).exists())

    def test_regular_users_are_denied(self):
        self.log_in_as(self.member)
        for method, url in self.admin_endpoints():
            with self.subTest(method=method, url=url):
                res = getattr(self.client, method)(url)
                self.assertIn(res.status_code, DENIED)
        self.member_profile.refresh_from_db()
        self.assertTrue(self.member_profile.is_active)
        self.assertTrue(User.objects.filter(pk=self.member.pk).exists())


class AdminListTests(AdminTestCase):
    def test_staff_can_list_profiles(self):
        res = self.client.get(LIST_URL)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data), Profile.objects.count())
        usernames = [item["username"] for item in res.data]
        self.assertIn("member", usernames)

    def test_list_includes_deactivated_profiles(self):
        self.member_profile.is_active = False
        self.member_profile.save()
        res = self.client.get(LIST_URL)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        usernames = [item["username"] for item in res.data]
        self.assertIn("member", usernames)

    def test_list_rejects_non_get_methods(self):
        res = self.client.post(LIST_URL, {}, format="json")
        self.assertEqual(res.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)


class AdminToggleTests(AdminTestCase):
    def test_toggle_deactivates_an_active_profile(self):
        res = self.client.patch(toggle_url(self.member.id))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertFalse(res.data["is_active"])
        self.member_profile.refresh_from_db()
        self.assertFalse(self.member_profile.is_active)

    def test_toggle_twice_reactivates_the_profile(self):
        self.client.patch(toggle_url(self.member.id))
        res = self.client.patch(toggle_url(self.member.id))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertTrue(res.data["is_active"])
        self.member_profile.refresh_from_db()
        self.assertTrue(self.member_profile.is_active)

    def test_toggle_unknown_user_returns_404(self):
        res = self.client.patch(toggle_url(99999))
        self.assertEqual(res.status_code, status.HTTP_404_NOT_FOUND)

    def test_toggle_rejects_get_requests(self):
        res = self.client.get(toggle_url(self.member.id))
        self.assertEqual(res.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)

    def test_deactivated_profile_is_hidden_from_public_view_until_reactivated(self):
        visible = self.client.get(public_profile_url(self.member.id))
        self.assertEqual(visible.status_code, status.HTTP_200_OK)

        self.client.patch(toggle_url(self.member.id))
        hidden = self.client.get(public_profile_url(self.member.id))
        self.assertEqual(hidden.status_code, status.HTTP_404_NOT_FOUND)

        self.client.patch(toggle_url(self.member.id))
        visible_again = self.client.get(public_profile_url(self.member.id))
        self.assertEqual(visible_again.status_code, status.HTTP_200_OK)


class AdminDeleteTests(AdminTestCase):
    def test_staff_can_delete_a_user(self):
        res = self.client.delete(delete_url(self.member.id))
        self.assertEqual(res.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(User.objects.filter(pk=self.member.pk).exists())

    def test_deleting_a_user_also_removes_their_profile(self):
        self.client.delete(delete_url(self.member.id))
        self.assertFalse(Profile.objects.filter(pk=self.member_profile.pk).exists())

    def test_delete_unknown_user_returns_404(self):
        res = self.client.delete(delete_url(99999))
        self.assertEqual(res.status_code, status.HTTP_404_NOT_FOUND)

    def test_deleted_users_token_stops_working(self):
        member_token = Token.objects.create(user=self.member)
        self.client.delete(delete_url(self.member.id))
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {member_token.key}")
        res = self.client.get("/api/profiles/me/")
        self.assertIn(res.status_code, DENIED)

    def test_delete_rejects_get_requests(self):
        res = self.client.get(delete_url(self.member.id))
        self.assertEqual(res.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)


class LoginStaffFlagTests(APITestCase):
    def test_login_reports_whether_the_user_is_staff(self):
        User.objects.create_user("staffer", "staff@example.com", "staffpass123", is_staff=True)
        User.objects.create_user("member", "member@example.com", "memberpass123")

        staff = self.client.post(
            LOGIN_URL, {"email": "staff@example.com", "password": "staffpass123"}, format="json"
        )
        member = self.client.post(
            LOGIN_URL, {"email": "member@example.com", "password": "memberpass123"}, format="json"
        )
        self.assertEqual(staff.status_code, status.HTTP_200_OK)
        self.assertEqual(member.status_code, status.HTTP_200_OK)
        self.assertTrue(staff.data["is_staff"])
        self.assertFalse(member.data["is_staff"])
