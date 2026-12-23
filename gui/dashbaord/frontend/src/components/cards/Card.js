import { shifts_data, limitedRangePresets,disabledDate,currentDate } from '../../utils/initialData.js';
import './Card.css';
import { DatePicker, Tooltip } from 'antd';
import dayjs from 'dayjs';
import { RefreshSvg, LeftArrowSvg, RightArrowSvg, BackArrowSvg } from '../svgicons/SvgIcons.js';
import { minMaxDate } from '../../utils/utilsFunctions.js';
import { useState } from 'react';

export default function Card({ title, value, parentClassName, childClassName, childClassName2,handleClick,source }) {
  return (
    <div className={parentClassName}>
      <p className={childClassName}>{title}</p>
      <p className={childClassName2} onClick={source &&handleClick} style={{textDecoration: source && 'underline',cursor: source && 'pointer'}}>{value}</p>
    </div>
  );
}

export  function ShiftsTab({shift,handleShift}){
  return(
    <div className='shifts_tabs'>
      {shifts_data?.map((item,index) => (
        <div key={index} className={`shifts_tab${item?.value == shift ? ' shifts_tab_active' : ''}`} onClick={() => handleShift(item?.value)}>
          <p>{item?.label}</p>
        </div>
      ))}
    </div>
  )
}

const { RangePicker } = DatePicker;

export function DateRangePicker({onRangeChange}){
  return (
    <RangePicker presets={limitedRangePresets} onChange={onRangeChange} className='overview_main_header_input' disabledDate={disabledDate} defaultValue={[dayjs(currentDate()), dayjs(currentDate())]} /> 
  )
}

export function RefreshButton({handleFunc}){
  return(
    <div className='main_header_refresh_btn' onClick={handleFunc}>
      <RefreshSvg />
    </div>
  )
}

export function PageHeaders({ title,handleDate,handleDateChange,date,onRangeChange,handleFunc }) {

  return (
    <div className="main_header">
      <p>{title}</p>
      <div className='main_header_controls'>
        {title == 'Overview' ?
          <div className="overview_main_header_btns">
            <LeftArrowSvg handleFunc={handleDate} title="datepicker"/>
            <input type="date" min={minMaxDate().minDate} max={minMaxDate().maxDate} className='overview_main_header_input' value={date} onChange={(e) => handleDateChange(e.target.value)}/>
            <RightArrowSvg handleFunc={handleDate} title="datepicker"/>
          </div> :
          title == 'Analytics' ? <DateRangePicker onRangeChange={onRangeChange} /> :
          <></>
        }
        { title == 'Overview' || title == 'Analytics' ? <RefreshButton handleFunc={handleFunc} /> : <></>}
      </div>
    </div>
  );
}

export function SummaryCards({ cardsData }) {
  return (
    <div className="summary_cards">
      {
        cardsData?.map((card, index) => (
          <div className='summary_card' key={index}>
            <div className='summary_card_svg' style={{background: card?.bgColor}}>
              {card?.svg}
            </div>
            <p className='summary_card_title'>{card?.title}</p>
            <p className='summary_card_value'>{card?.value}</p>
          </div>
        ))
      }
    </div>
  );
}

export function BoxHeader({title,handleFunc,source,setAlaramHistory}){
  return (
    <div className='box_header_title_parent'>
  <div className="box_header_title">
    {(title === "Inspection Details" || source === "Software Inspections Page") ? <BackArrowSvg handleFunc={handleFunc}/> :<div className="box_header_title_div"></div>}
    <p style={{fontSize: title === "Inspection Details" ? "24px" : null, fontWeight: title === "Inspection Details" ? "600" : null, lineHeight: title === "Inspection Details" ? "1.25": null,color: title === "Inspection Details" ? "#101623" : null}}>{title}</p>
      </div>
    {title === "Alarm History" ? <button className='clear_alarm_history_button' type='button' onClick={()=> setAlaramHistory([])}>Clear Alarm History</button>: null }
  </div>
  )
}

export function BoxText({value,describe,maxValue,parentClassName,childClassName}){
  const widthPercent = maxValue > 0 ? (value > 0 ? `${(value / maxValue) * 90}% - 6px` : '3%') : '0%';
  return (
    <div className={parentClassName}>
        <div className={childClassName} style={{width: describe === "Percent" ? widthPercent : null}}></div>
        <p>{value}</p>
    </div>
  )
}

export function Pagination({ handlePageChange, page, data }) {
  const totalPages = Math.ceil(data.length / 10);
  const MAX_VISIBLE = 5;

  const [goTo, setGoTo] = useState("");

  // Calculate visible page window
  let startPage = Math.max(0, page - Math.floor(MAX_VISIBLE / 2));
  let endPage = startPage + MAX_VISIBLE - 1;

  if (endPage >= totalPages) {
    endPage = totalPages - 1;
    startPage = Math.max(0, endPage - MAX_VISIBLE + 1);
  }

  const handleGoToSubmit = (e) => {
    e.preventDefault();

    if (!goTo) return;

    let target = parseInt(goTo);

    if (isNaN(target)) return;

    // Clamp range
    target = Math.min(Math.max(target, 1), totalPages);

    handlePageChange(target - 1);
    setGoTo("");
  };

  return (
    <div className="pagination_main">
      <p>Page {page + 1} of {totalPages}</p>

      <div className="pagination_main_right">
        {/* LEFT ARROW */}
        {page === 0 ? (
          <LeftArrowSvg status="not-allowed" title="pagination" />
        ) : (
          <LeftArrowSvg
            status="allowed"
            title="pagination"
            handleFunc={() => handlePageChange(page - 1)}
          />
        )}

        {/* PAGE NUMBERS */}
        {Array.from({ length: totalPages }).map((_, index) => {
          if (index >= startPage && index <= endPage) {
            return (
              <div
                key={index}
                className={`pagination_main_right_number${
                  index === page ? " pagination_main_right_number_active" : ""
                }`}
                onClick={() => handlePageChange(index)}
              >
                <p>{index + 1}</p>
              </div>
            );
          }
          return null;
        })}

        {/* RIGHT ARROW */}
        {page + 1 === totalPages ? (
          <RightArrowSvg status="not-allowed" title="pagination" />
        ) : (
          <RightArrowSvg
            status="allowed"
            title="pagination"
            handleFunc={() => handlePageChange(page + 1)}
          />
        )}

        {/* GO TO PAGE */}
        {totalPages > 5 && (
          <>
            <p className='input_pagination_text'>Go to</p>
            <form onSubmit={handleGoToSubmit} className="pagination_goto">

              <input
                type="number"
                min={1}
                max={totalPages}
                value={goTo}
                onChange={(e) => setGoTo(e.target.value)}
                className="pagination_goto_input"
              />
            </form>
            <p className='input_pagination_text'>Page</p>

          </>
        )}
      </div>
    </div>
  );
}

