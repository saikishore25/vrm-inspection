import Loader from "./loader/Loader.jsx";
import "./tables/Table.css";



export default function FaultTable({
  page,
  headers,
  data,
  loader,
}) {
  return (
    <table className="hmi_table_div">
      <thead>
        <tr className="table_thead_tr">
          {headers.map((h, i) => (
            <th key={i}>{h}</th>
          ))}
        </tr>
      </thead>

      <tbody>
        {loader ? (
          <tr>
            <td colSpan={headers.length} style={{ textAlign: "center" }}>
              <Loader />
            </td>
          </tr>
        ) : data?.length ? (
          data
            .slice(page * 10, page * 10 + 10)
            .map((item, index) => {
              const rowIndex = page * 10 + index;

              return (
                <tr key={rowIndex}>
                  <td>{item.fault_id}</td>

                  <td style={{ fontWeight: 600 }}>
                    {item.fault_name}
                  </td>

                  <td>
                    {item.description ? (
                      <div>
                        <p><b>Cause:</b></p>
                        <ul>
                          {item.description.cause?.length > 0 ? (
                            item.description.cause.map((c, i) => (
                              <li key={`cause-${i}`}>{c}</li>
                            ))
                          ) : (
                            <li>--</li>
                          )}
                        </ul>

                        <p><b>Remedy:</b></p>
                        <ul>
                          {item.description.remedy?.length > 0 ? (
                            item.description.remedy.map((r, i) => (
                              <li key={`remedy-${i}`}>{r}</li>
                            ))
                          ) : (
                            <li>--</li>
                          )}
                        </ul>
                      </div>
                    ) : (
                      "--"
                    )}

                  </td>

                  <td>
                    {item.occured_time
                      ? new Date(item.occured_time).toLocaleString()
                      : "--"}
                  </td>

                  <td>
                    {item.reset_time ? (
                      <span style={{ color: "green", fontWeight: 600 }}>
                        {new Date(item.reset_time).toLocaleString()}
                      </span>
                    ) : (
                      <span style={{ color: "#ff7252", fontWeight: 600 }}>
                        Not Reset
                      </span>
                    )}
                  </td>
                </tr>
              );
            })
        ) : (
          <tr>
            <td colSpan={headers.length}>
              <h2 style={{ textAlign: "center" }}>No Fault Records</h2>
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
