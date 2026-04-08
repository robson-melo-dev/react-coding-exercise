import React, { useState, useEffect } from "react";
import "./GetTicket.css";
import back_icon from "../../assets/vector/chevronCircle2.svg";
import { Link, useLocation } from "react-router-dom";
import Error from "../Error/Error";
import Loader from "../Loader/Loader";

function GetTicket() {
  const location = useLocation();
  const { id } = location.state;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch(`${process.env.REACT_APP_API_URL}/v5/launches/${id}`)
      .then((res) => res.json())
      .then((launch) => {
        return fetch(`${process.env.REACT_APP_API_URL}/v4/rockets/${launch.rocket}`)
          .then((res) => res.json())
          .then((rocket) => {
            setData({ ...launch, rocketData: rocket });
            setLoading(false);
          });
      })
      .catch((err) => {
        setError(err);
        setLoading(false);
      });
  }, [id]);

  if (loading) return <Loader />;
  if (error) return <Error error={error} />;

  function printTicket() {
    window.print();
  }

  const year = new Date(data.date_utc).getUTCFullYear();

  return (
    <div className="ticket-wrapper">
      <div className="wrapper-2">
        <div className="wrapper-3">
          <div className="back">
            <Link to="/">
              <img src={back_icon} alt="" />
            </Link>
          </div>
          <div className="ticket">
            <div className="mission-details">
              <div className="year_wrapper">
                <div className="launch_year">
                  <h6>LAUNCH YEAR</h6>
                  <h3 className="year">{year}</h3>
                </div>
              </div>
              <div className="mission_name">
                <h4>MISSION NAME</h4>
                <h1 className="name">{data.name}</h1>
              </div>
              <div className="rocket_details">
                <div className="rocket_name">
                  <h4>ROCKET NAME</h4>
                  <h4 className="r_name">{data.rocketData?.name}</h4>
                </div>
                <div className="rocket_type">
                  <h4>ROCKET TYPE</h4>
                  <h4 className="r_type">{data.rocketData?.type}</h4>
                </div>
              </div>
            </div>
          </div>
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
