import { Users, MapPin, Camera, Video, Globe } from "lucide-react";
import { Link } from "react-router-dom";
import "./MusicianCard.css";

function MusicianCard({ musician }) {
  const displayName =
    musician.display_name?.trim() || "Unnamed musician";

  const matchScore = Math.round(musician.match_score ?? 0);
  const location = [
    musician.city?.trim(),
    musician.state?.trim()
  ].filter(Boolean).join(", ");

  const socials = [
    {
        name: "Instagram",
        url: musician.instagram,
        Icon: Camera
    },
    {
        name: "YouTube",
        url: musician.youtube,
        Icon: Video
    },
    {
        name: "Website",
        url: musician.website,
        Icon: Globe
    }
  ].filter((social) => social.url?.trim());

  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();

  const matchColor =
    matchScore >= 75
      ? "#16a34a"
      : matchScore >= 40
      ? "#ca8a04"
      : "#64748b";

  return (
    <article
      className="musician-card"
      style={{ "--match-color": matchColor }}
    >

      <div className="musician-card-header">

        <div className="musician-card-avatar">
          {initials}
        </div>

        <div className="musician-card-identity">
            <h2>{displayName}</h2>
            <span>{musician.experience_level} musician</span>

            {location && (
                <div className="musician-card-location">
                <MapPin size={13} />
                <span>{location}</span>
                </div>
            )}
        </div>

        <div className="musician-card-match">
          <strong>{matchScore}%</strong>
          <span>Match</span>
        </div>

      </div>

      <div
        className="musician-card-match-track"
        role="meter"
        aria-label="Compatibility score"
        aria-valuenow={matchScore}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="musician-card-match-fill"
          style={{ width: `${matchScore}%` }}
        />
      </div>

      <p className="musician-card-bio">
        {musician.bio || "No bio provided."}
      </p>

      <div className="musician-card-section">
        <h3>Instruments</h3>

        <div className="musician-card-tags">
          {musician.instruments.length > 0 ? (
            musician.instruments.map((instrument) => (
              <span
                key={instrument}
                className="musician-card-tag instrument"
              >
                {instrument}
              </span>
            ))
          ) : (
            <span className="musician-card-empty">
              None specified
            </span>
          )}
        </div>
      </div>

      <div className="musician-card-section">
        <h3>Genres</h3>

        <div className="musician-card-tags">
          {musician.genres.length > 0 ? (
            musician.genres.map((genre) => (
              <span
                key={genre}
                className="musician-card-tag genre"
              >
                {genre}
              </span>
            ))
          ) : (
            <span className="musician-card-empty">
              None specified
            </span>
          )}
        </div>
      </div>

      <div className="musician-card-footer">
        <Users size={16} />

        <span>
          Looking for: {musician.looking_for.length > 0
            ? musician.looking_for.join(", ")
            : "Not specified"}
        </span>
      </div>

      {socials.length > 0 && (
        <div className="musician-card-socials">
          <span>Socials</span>

          <div className="musician-card-social-links">
            {socials.map(({ name, url, Icon }) => (
              <a
                key={name}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="musician-card-social-link"
                title={name}
                aria-label={name}
              >
                <Icon size={18} />
              </a>
            ))}
          </div>
        </div>
      )}

    </article>
  );
}

export default MusicianCard;