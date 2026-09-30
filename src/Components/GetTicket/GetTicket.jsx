import React from "react";
import "./GetTicket.css";
import back_icon from "../../assets/vector/chevronCircle2.svg";
import { Link, useParams } from "react-router-dom";
import Error from "../Error/Error";
import Loader from "../Loader/Loader";
import useLaunch from "../../hooks/useLaunch";
import { launchYear } from "../../api/launchLibrary";

function GetTicket() {
  // Read from the route, not from navigation state, so reloading or deep
  // linking a ticket works.
  const { id } = useParams();
  const { launch, isLoading, error } = useLaunch(id);

  function printTicket() {
    window.print();
  }

  function renderTicket() {
    if (isLoading) return <Loader />;

    if (error?.kind === "not-found") {
      return (
        <div className="ticket">
          <div className="mission-details">
            <h3>We couldn't find that launch.</h3>
            <Link to="/">Back to all launches</Link>
          </div>
        </div>
      );
    }

    if (error) return <Error error={error} />;

    return (
      <div className="ticket">
        <div className="mission-details">
          <div className="year_wrapper">
            <div className="launch_year">
              <h6>LAUNCH YEAR</h6>
              <h3 className="year">{launchYear(launch.launchDate)}</h3>
            </div>
          </div>
          <div className="mission_name">
            <h4>MISSION NAME</h4>
            <h1 className="name">{launch.missionName}</h1>
          </div>
          <div className="rocket_details">
            <div className="rocket_name">
              <h4>ROCKET NAME</h4>
              <h4 className="r_name">{launch.rocketName}</h4>
            </div>
            <div className="rocket_type">
              <h4>ROCKET TYPE</h4>
              <h4 className="r_type">{launch.rocketType}</h4>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ticket-wrapper">
      <div className="wrapper-2">
        <div className="wrapper-3">
          <div className="back">
            <Link to="/">
              <img src={back_icon} alt="" />
            </Link>
          </div>
          {renderTicket()}
        </div>
        <div className="print">
          <button className="btn-primary" onClick={printTicket}>
            Print Ticket
          </button>
        </div>
      </div>
    </div>
  );
}

export default GetTicket;
