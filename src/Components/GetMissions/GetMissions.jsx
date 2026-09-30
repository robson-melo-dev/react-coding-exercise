import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Error from "../Error/Error";
import Loader from "../Loader/Loader";
import "./GetMissions.css";
import Arrow from "./Arrow";
import next_icon from "../../assets/vector/chevronCircle.svg";
import logo from "../../assets/vector/wordmark.svg";
import useLaunches from "../../hooks/useLaunches";
import { ORDERING, launchYear } from "../../api/launchLibrary";

const SEARCH_DEBOUNCE_MS = 400;

/**
 * Launch Library 2 orders `/launches/` on `net` and `name` only — it answers
 * 200 for any other `ordering` value and silently ignores it. So only two of
 * the four columns can carry a sort control; the other two render as plain
 * text rather than as a control that does nothing.
 */
const COLUMNS = [
  { id: "missionName", label: "MISSION NAME", sortKey: null },
  { id: "rocketName", label: "ROCKET NAME", sortKey: ORDERING.rocketName },
  { id: "rocketType", label: "ROCKET TYPE", sortKey: null, center: true },
  { id: "launchDate", label: "LAUNCH YEAR", sortKey: ORDERING.launchDate, center: true },
];

function GetMissions() {
  const [sortColumn, setSortColumn] = useState("launchDate");
  const [direction, setDirection] = useState("desc");
  const [searchWord, setSearchWord] = useState("");
  const [search, setSearch] = useState("");

  // Debounced so typing costs one request, not one per keystroke — the API
  // allows roughly 15 per hour.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchWord.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchWord]);

  const ordering = `${direction === "desc" ? "-" : ""}${ORDERING[sortColumn]}`;

  const { launches, total, isLoading, isLoadingMore, error, hasMore, loadMore } =
    useLaunches({ search, ordering });

  function sortBy(column) {
    if (!column.sortKey) return;

    if (column.id === sortColumn) {
      setDirection(direction === "asc" ? "desc" : "asc");
    } else {
      setSortColumn(column.id);
      setDirection("asc");
    }
  }

  function handleSearchWord(e) {
    setSearchWord(e.target.value);
  }

  function submitSearch(e) {
    e.preventDefault();
    setSearch(searchWord.trim());
  }

  function renderHeaderCell(column) {
    const className = `mission-header-cell${column.center ? " center" : ""}`;

    if (!column.sortKey) {
      return (
        <h4 className={className} key={column.id}>
          <span className="column-title-static">{column.label}</span>
        </h4>
      );
    }

    return (
      <h4 className={className} key={column.id}>
        <span className="column-title" onClick={() => sortBy(column)}>
          {column.label}
        </span>
        <Arrow
          direction={direction}
          visible={sortColumn === column.id ? "visible" : ""}
        />
      </h4>
    );
  }

  function renderBody() {
    if (isLoading) return <Loader />;
    if (error) return <Error error={error} />;

    if (launches.length === 0) {
      return (
        <div className="mission">
          <h3>No results found for the search...</h3>
        </div>
      );
    }

    return (
      <>
        {launches.map((launch) => (
          <Link to={`/ticket/${launch.id}`} key={launch.id}>
            <div className="mission">
              <div className="cell">{launch.missionName}</div>
              <div className="cell">{launch.rocketName}</div>
              <div className="cell center">{launch.rocketType}</div>
              <div className="cell center">{launchYear(launch.launchDate)}</div>
              <div className=" center">
                <img src={next_icon} alt="" className="next-icon" />
              </div>
            </div>
          </Link>
        ))}

        {hasMore && (
          <div className={"load-more"}>
            <p className="page">
              {launches.length} of {total}
            </p>
            <button
              className="btn-primary"
              onClick={loadMore}
              disabled={isLoadingMore}
            >
              {isLoadingMore ? "Loading..." : "Load More"}
            </button>
          </div>
        )}
      </>
    );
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
          <button className="btn-primary btn_search" onClick={submitSearch}>
            Search
          </button>
        </header>
      </div>

      <div className="missions-table">
        <div className="missions">
          <div className="mission-header">{COLUMNS.map(renderHeaderCell)}</div>
          <div className="thin_ruler">
            <div className="fat_ruler"></div>
          </div>

          {renderBody()}
        </div>
      </div>
    </div>
  );
}

export default GetMissions;
