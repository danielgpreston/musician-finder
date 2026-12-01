import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import MusicianCard from "../components/MusicianCard";
import "./Discover.css";

function Discover() {
  const navigate = useNavigate();

  const [musicians, setMusicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchMatches() {
      const token = sessionStorage.getItem("authToken");

      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      try {
        const response = await fetch("/api/profiles/matches/", {
          headers: {
            Authorization: `Token ${token}`
          },
          signal: controller.signal
        });

        if (response.status === 401) {
          sessionStorage.removeItem("authToken");
          navigate("/login", { replace: true });
          return;
        }

        if (!response.ok) {
          throw new Error("Failed to load musician matches.");
        }

        const data = await response.json();

        setMusicians(data);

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

    fetchMatches();

    return () => controller.abort();

  }, [navigate]);

  return (
    <main className="discover-page">

      <header className="discover-header">
        <h1>Discover</h1>
        <p>Find musicians who match your musical interests.</p>
      </header>

      {loading ? (
        <p className="discover-message">
          Finding musicians...
        </p>
      ) : error ? (
        <p className="discover-error" role="alert">
          {error}
        </p>
      ) : musicians.length === 0 ? (
        <p className="discover-message">
          No musicians found.
        </p>
      ) : (
        <>
          <div className="discover-results">
            <span>
              {musicians.length} {musicians.length === 1
                ? "musician"
                : "musicians"} found
            </span>

            <span>Sorted by compatibility</span>
          </div>

          <div className="discover-grid">
            {musicians.map((musician) => (
              <MusicianCard
                key={musician.id}
                musician={musician}
              />
            ))}
          </div>
        </>
      )}

    </main>
  );
}

export default Discover;