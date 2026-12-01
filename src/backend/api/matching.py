from .models import Profile


def calculate_match_score(current_profile, candidate_profile):
    score = 0

    current_instruments = set(
        current_profile.instruments.values_list("name", flat=True)
    )

    candidate_instruments = set(
        candidate_profile.instruments.values_list("name", flat=True)
    )

    current_genres = set(
        current_profile.genres.values_list("name", flat=True)
    )

    candidate_genres = set(
        candidate_profile.genres.values_list("name", flat=True)
    )

    current_looking_for = set(
        current_profile.looking_for.values_list("name", flat=True)
    )

    candidate_looking_for = set(
        candidate_profile.looking_for.values_list("name", flat=True)
    )

    if current_looking_for:
        matches = current_looking_for & candidate_instruments
        score += 30 * len(matches) / len(current_looking_for)

    if current_genres:
        matches = current_genres & candidate_genres
        score += 25 * len(matches) / len(current_genres)

    if candidate_looking_for:
        matches = candidate_looking_for & current_instruments
        score += 25 * len(matches) / len(candidate_looking_for)

    current_city = (current_profile.city or "").strip().lower()
    candidate_city = (candidate_profile.city or "").strip().lower()

    current_state = (current_profile.state or "").strip().lower()
    candidate_state = (candidate_profile.state or "").strip().lower()

    if current_state and current_state == candidate_state:
        score += 5

        if current_city and current_city == candidate_city:
            score += 10

    if current_profile.experience_level == candidate_profile.experience_level:
        score += 5

    return round(score, 2)


def get_matches(current_profile):
    candidates = Profile.objects.filter(
        is_active=True,
        user__is_active=True
    ).exclude(
        user_id=current_profile.user_id
    )

    matches = []

    for candidate in candidates:
        score = calculate_match_score(
            current_profile,
            candidate
        )

        matches.append({
            "profile": candidate,
            "match_score": score
        })

    matches.sort(
        key=lambda match: match["match_score"],
        reverse=True
    )

    return matches