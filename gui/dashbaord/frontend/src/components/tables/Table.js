import Loader from "../loader/Loader.jsx";
import "./Table.css";
import { baseURL } from "../../services/inspectionService.js";
import useROS from "../../hooks/useRos.js";
import { DeleteSvg, EditSvg } from "../svgicons/SvgIcons.js";
import { message, Popover, Popconfirm } from "antd";

export default function Table({
  page,
  headers,
  data,
  title,
  loader,
  source,
  selectedPart,
  setSelectedPart,
  handleDelete,
  handleEdit,
}) {
  const { publishOutput } = useROS();

  // console.log("Selected Part:", selectedPart)
  return (
    <table
      className="hmi_table_div"
      style={{ marginTop: source === "HMI-AH" && "20px" }}
    >
      {/* <thead>
        <tr className='table_thead_tr'>
          {headers?.map((item, index) => (
            <th key={index}>{item}</th>
          ))}
        </tr>
      </thead> */}
      <thead>
        {source !== "HMI" && (
            <tr className="table_thead_tr">
                {headers?.map((item, index) => {

                    let unit = "";

                    if(item === "PITCH DISTANCE" || item === "GUIDE DISTANCE"){
                        unit = " (mm)";
                    } 
                    
                    else if(item === "ARM POSITION"){
                        unit = " (deg)";
                    }

                    return <th key={index}>{item}{unit}</th>;
                })}
            </tr>
        )}

      </thead>
      <tbody>
        {loader ? (
          <tr>
            <td colSpan={headers?.length} style={{ textAlign: "center" }}>
              <Loader />
            </td>
          </tr>
        ) : data?.length ? (
          source === "HMI" ? (
            data?.slice(page * 10, (page + 1) * 10).map((item, index) => (
              <tr key={item[0]}>
                <td
                  style={{
                    color: "#101623",
                    fontWeight: "500",
                    fontSize: "16px",
                  }}
                >
                  {item[1]?.text}
                </td>
                <td
                  className={`hmi_register ${
                    item?.[1]?.status ? "blinking" : ""
                  }`}
                  style={{
                    marginTop: "12px",
                    cursor: title === "Output" ? "pointer" : "default",
                  }}
                  onClick={() => title === "Output" && publishOutput(item[0])}
                >
                  {item[1]?.register}
                </td>
              </tr>
            ))
          ) : (
            data.slice(page * 10, page * 10 + 10).map((item, index) => {
              const rowIndex = page * 10 + index;
              return (
                <tr
                  key={rowIndex}
                  className={
                    selectedPart?.part_name === item?.part_name
                      ? "selected-row"
                      : ""
                  }
                  onClick={() => setSelectedPart(item)}
                >
                  <td>{rowIndex + 1}</td>
                  <td>{item?.part_name}</td>
                  <td>{item?.guide_distance}</td>
                  <td>{item?.arm_position}</td>
                  <td>{item?.pitch_distance}</td>
                  {item?.defects?.length > 0  ? 
                  <td>
                    <Popover placement="right" title="Defects List" content={ 
                        <div>
                          {item?.defects?.map((defect, index) => (
                            <p key={index} style={{ margin: 0 }}>
                              {index + 1}. {defect}
                            </p>
                          ))}
                        </div>
                      } trigger="hover"
                    >
                      <p
                        style={{
                          color:  "#395dab" ,
                          fontWeight: 600,
                          margin: 0,
                          textDecoration:  "underline",
                        }}
                      >
                        View Defects List
                      </p>
                    </Popover>
                  </td> : 
                  <td>
                    <p  
                    style={{
                      color:  "#ff7252",
                      fontWeight: 600,
                      margin: 0,
                    }}>
                        No Defects created
                    </p>
                  </td>
                } 
                <td>
                  <Popconfirm
                    title="Delete Recipe"
                    description="Are you sure you want to delete this recipe?"
                    okText="Yes"
                    cancelText="No"
                    onConfirm={(e) => {
                      e?.stopPropagation();
                      handleDelete(item);
                      message.success("Deleted successfully");
                    }}
                    onCancel={(e) => {
                      e?.stopPropagation();
                    }}
                  >
                    <div
                      className="delete_svg_bg"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <DeleteSvg />
                    </div>
                  </Popconfirm>
                </td>
                <td>
                  <div
                    className="delete_svg_bg"
                    onClick={(e) => {
                      e.stopPropagation();  
                      handleEdit(item);   
                    }}
                  >
                    <EditSvg />
                  </div>
                </td>

                </tr>
              );
            })
          )
        ) : (
          <tr>
            <td colSpan={headers?.length}>
              <h2 style={{ textAlign: "center" }}>No Data</h2>
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
