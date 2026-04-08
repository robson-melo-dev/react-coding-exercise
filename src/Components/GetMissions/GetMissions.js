import React, { useState, useEffect } from "react";
import Error from "../Error/Error";
import Loader from "../Loader/Loader";
import "./GetMissions.css";
import Arrow from "./Arrow.js";
import next_icon from "../../assets/vector/chevronCircle.svg";
import logo from "../../assets/vector/wordmark.svg";
import { Link } from "react-router-dom";

function GetMissions() {
  const [allLaunches, setAllLaunches] = useState([]);
  const [launches, setLaunches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(6);
  const [direction, setDirection] = useState("asc");
  const [searchWord, setSearchWord] = useState("");
  const [visibleArrow, setVisibleArrow] = useState({
    name: "",
    r_name: "",
    r_type: "",
    l_year: "",
  });

  useEffect(() => {
    fetch(`${process.env.REACT_APP_API_URL}/v5/launches/query`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: {},
        options: {
          populate: ["rocket"],
          pagination: false,
        },
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setAllLaunches(data.docs);
        setLaunches(data.docs);
        setLoading(false);
      })
      .catch((err) => {
        setError(err);
        setLoading(false);
      });
  }, []);

  if (loading) return <Loader />;
  if (error) return <Error error={error} />;

  const limit = launches.length;

  function loadMore(e) {
    e.preventDefault();
    if (page + 6 < limit) {
      setPage(page + 6);
    } else {
      setPage(limit);
    }
  }

  function sortResult(e) {
    const id = e.target.id;
    const newDirection = direction === "asc" ? "desc" : "asc";

    let sorted = [...launches].sort((a, b) => {
      let valA = "";
      let valB = "";

      if (id === "name") {
        valA = a.name || "";
        valB = b.name || "";
        setVisibleArrow({ name: "visible", r_name: "", r_type: "", l_year: "" });
      } else if (id === "r_name") {
        valA = a.rocket?.name || "";
        valB = b.rocket?.name || "";
        setVisibleArrow({ name: "", r_name: "visible", r_type: "", l_year: "" });
      } else if (id === "r_type") {
        valA = a.rocket?.type || "";
        valB = b.rocket?.type || "";
        setVisibleArrow({ name: "", r_name: "", r_type: "visible", l_year: "" });
      } else if (id === "l_year") {
        valA = a.date_utc || "";
        valB = b.date_utc || "";
        setVisibleArrow({ name: "", r_name: "", r_type: "", l_year: "visible" });
      }

      if (valA < valB) return newDirection === "asc" ? -1 : 1;
      if (valA > valB) return newDirection === "asc" ? 1 : -1;
      return 0;
    });

    setDirection(newDirection);
    setLaunches(sorted);
    setPage(6);
  }

  function handleSearchWord(e) {
    setSearchWord(e.target.value);
  }

  function searchMissions() {
    const filtered = allLaunches.filter((launch) =>
      launch.name.toLowerCase().includes(searchWord.toLowerCase())
    );
    setLaunches(filtered);
    setPage(6);
  }

  function renderLoadMore() {
    if (limit > 6) {
      return (
        <div className={"load-more"}>
          <p className="page">
            {Math.min(page, limit)} of {limit}
          </p>
          <button className="btn-primary" onClick={loadMore}>
            Load More
          </button>
        </div>
      );
    }
  }

  function renderNoResults() {
    if (limit === 0) {
      return (
        <div className="mission">
          <h3>No results found for the search...</h3>
        </div>
      );
    }
  }

  return (
    <div className="wrapper">
      <div className="header-wrapper">
        <header className="header">
          <img src={logo} alt="" className="logo" />
          <input
            type="text"
            className="search_input"
            placeholder={"Search for flights"}
            value={searchWord}
            onChange={handleSearchWord}
          />
          <button className="btn-primary btn_search" onClick={searchMissions}>
            Search
          </button>
        </header>
      </div>

      <div className="missions-table">
        <div className="missions">
          <div className="mission-header">
            <h4 className="mission-header-cell">
              <span id="name" className="column-title" onClick={sortResult}>
                MISSION NAME
              </span>
              <Arrow direction={direction} visible={visibleArrow.name} />
            </h4>
            <h4 className="mission-header-cell">
              <span id="r_name" className="column-title" onClick={sortResult}>
                ROCKET NAME
              </span>
              <Arrow direction={direction} visible={visibleArrow.r_name} />
            </h4>
            <h4 className="mission-header-cell center">
              <span id="r_type" className="column-title" onClick={sortResult}>
                ROCKET TYPE
              </span>
              <Arrow direction={direction} visible={visibleArrow.r_type} />
            </h4>
            <h4 className="mission-header-cell center">
              <span id="l_year" className="column-title" onClick={sortResult}>
                LAUNCH YEAR
              </span>
              <Arrow direction={direction} visible={visibleArrow.l_year} />
            </h4>
          </div>
          <div className="thin_ruler">
            <div className="fat_ruler"></div>
          </div>

          {launches.map((mission, index) => {
            const year = new Date(mission.date_utc).getUTCFullYear();
            if (index < page) {
              return (
                <Link to="/ticket" state={{ id: mission.id }} key={mission.id}>
                  <div className={"mission"}>
                    <div className="cell">{mission.name}</div>
                    <div className="cell">{mission.rocket?.name}</div>
                    <div className="cell center">{mission.rocket?.type}</div>
                    <div className="cell center">{year}</div>
                    <div className="center">
                      <img src={next_icon} alt="" className="next-icon" />
                    </div>
                  </div>
                </Link>
              );
            }
            return null;
          })}

          {renderNoResults()}
          {renderLoadMore()}
        </div>
      </div>
    </div>
  );
}

export default GetMissions;
