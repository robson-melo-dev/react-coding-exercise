import React from 'react'
import './Arrow.css'
import arrow from "../../assets/vector/arrow.svg";

// arrow.svg points up as authored; .arrow-down rotates it 180deg.
// Ascending therefore takes .arrow-up, descending .arrow-down.
function Arrow(props) {
  return (
    <span className={'arrow ' + props.visible}>
      <img
        src={arrow}
        className={props.direction === 'asc' ? 'arrow-up' : 'arrow-down'}
        alt=''
      />
    </span>
  )
}

export default Arrow
