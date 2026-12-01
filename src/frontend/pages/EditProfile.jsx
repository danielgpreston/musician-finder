import { useState, useEffect } from "react";
import { ArrowLeft } from "lucide-react";

import { Link, useNavigate, useLocation } from "react-router-dom";
import MultiSelect from "../components/MultiSelect";
import "./EditProfile.css";

function EditProfile() {
  const navigate = useNavigate();
  const location = useLocation();
  const initialSetup = location.state?.initialSetup === true;
  const [formData, setFormData] = useState(null);
  const [options, setOptions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchData() {
      const token = sessionStorage.getItem("authToken");

      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      try {
        const headers = {
          Authorization: `Token ${token}`
        };

        const [profileResponse, optionsResponse] = await Promise.all([
          fetch("/api/profiles/me/", {
            headers,
            signal: controller.signal
          }),
          fetch("/api/options/", {
            headers,
            signal: controller.signal
          })
        ]);

        if (profileResponse.status === 401 ||
            optionsResponse.status === 401) {
          sessionStorage.removeItem("authToken");
          navigate("/login", { replace: true });
          return;
        }

        if (!profileResponse.ok || !optionsResponse.ok) {
          throw new Error("Failed to load profile data.");
        }

        const profileData = await profileResponse.json();
        const optionsData = await optionsResponse.json();

        setFormData(profileData);
        setOptions(optionsData);

      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchData();

    return () => controller.abort();
  }, [navigate]);

  function handleChange(e) {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  }

  function handleMultiSelect(name, values) {
    setFormData((prev) => ({
      ...prev,
      [name]: values
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (saving) return;

    setSaving(true);
    setSaveError("");

    const token = sessionStorage.getItem("authToken");

    if (!token) {
      setSaving(false);
      navigate("/login", { replace: true });
      return;
    }

    const payload = {
      display_name: formData.display_name,
      bio: formData.bio,
      city: formData.city,
      state: formData.state,
      experience_level: formData.experience_level,
      instruments: formData.instruments,
      genres: formData.genres,
      looking_for: formData.looking_for,
      instagram: formData.instagram,
      youtube: formData.youtube,
      website: formData.website
    };

    try {
      const response = await fetch("/api/profiles/me/", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Token ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (response.status === 401) {
        sessionStorage.removeItem("authToken");
        navigate("/login", { replace: true });
        return;
      }

      if (!response.ok) {
        const data = await response.json().catch(() => null);

        console.error("Profile update failed:", data);

        throw new Error("Failed to save profile. Please check your inputs.");
      }

      if (initialSetup) {
        navigate("/home", { replace: true });
      } else {
        navigate("/profile/me");
      }

    } catch (err) {
      setSaveError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p>Loading...</p>;
  }

  if (error) {
    return <p>Error: {error}</p>;
  }

  return (
    <main className="edit-profile-page">
      <section className="edit-profile-card">
        <header className="edit-profile-header">
          <Link to="/profile/me" className="edit-profile-back">
            <ArrowLeft size={22} />
          </Link>

          <h1>Edit Profile</h1>
        </header>

        <p>Customize your musician profile.</p>

        <form className="edit-profile-form" onSubmit={handleSubmit}>

          <div className="edit-profile-field">
            <label htmlFor="display_name">Display Name</label>
            <input
              id="display_name"
              name="display_name"
              value={formData.display_name}
              onChange={handleChange}
              placeholder="Your display name"
            />
          </div>

          <div className="edit-profile-field">
            <label htmlFor="bio">Bio</label>
            <textarea
              id="bio"
              name="bio"
              value={formData.bio}
              onChange={handleChange}
              placeholder="Tell us about yourself as a musician..."
              rows={5}
            />
          </div>

          <div className="edit-profile-row">
            <div className="edit-profile-field">
              <label htmlFor="city">City (optional)</label>
              <input
                id="city"
                name="city"
                value={formData.city}
                onChange={handleChange}
              />
            </div>

            <div className="edit-profile-field">
              <label htmlFor="state">State (optional)</label>
              <input
                id="state"
                name="state"
                value={formData.state}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="edit-profile-field">
            <label htmlFor="experience_level">Experience Level</label>
            <select
              id="experience_level"
              name="experience_level"
              value={formData.experience_level}
              onChange={handleChange}
            >
              {options.experience_levels.map((level) => (
                <option key={level} value={level}>
                  {level.charAt(0).toUpperCase() + level.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <MultiSelect
            label="Instruments"
            options={options.instruments}
            selected={formData.instruments}
            onChange={(values) => handleMultiSelect("instruments", values)}
            placeholder="Search instruments..."
          />

          <MultiSelect
            label="Genres"
            options={options.genres}
            selected={formData.genres}
            onChange={(values) => handleMultiSelect("genres", values)}
            placeholder="Search genres..."
          />

          <MultiSelect
            label="Looking For"
            options={options.instruments}
            selected={formData.looking_for}
            onChange={(values) => handleMultiSelect("looking_for", values)}
            placeholder="Search for collaborators..."
          />

          <div className="edit-profile-section">
            <h2>Social Links</h2>
            <p>Optionally showcase your music and projects.</p>

            <div className="edit-profile-field">
              <label htmlFor="instagram">Instagram</label>
              <input
                id="instagram"
                name="instagram"
                type="url"
                value={formData.instagram || ""}
                onChange={handleChange}
                placeholder="https://instagram.com/..."
              />
            </div>

            <div className="edit-profile-field">
              <label htmlFor="youtube">YouTube</label>
              <input
                id="youtube"
                name="youtube"
                type="url"
                value={formData.youtube || ""}
                onChange={handleChange}
                placeholder="https://youtube.com/..."
              />
            </div>

            <div className="edit-profile-field">
              <label htmlFor="website">Website</label>
              <input
                id="website"
                name="website"
                type="url"
                value={formData.website || ""}
                onChange={handleChange}
                placeholder="https://..."
              />
            </div>
          </div>

          {saveError && (
            <p className="edit-profile-error" role="alert">
              {saveError}
            </p>
          )}

          <button
            type="submit"
            className="edit-profile-save"
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Profile"}
          </button>

        </form>

      </section>
    </main>
  );
}

export default EditProfile;