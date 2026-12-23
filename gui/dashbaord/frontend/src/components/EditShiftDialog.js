import React from "react";
import { Dialog, DialogTitle, DialogContent, DialogActions } from "@mui/material";
import Cross1 from "../images/Cross1.svg";

const EditShiftDialog = ({
  open,
  onClose,
  shiftData,
  setShiftData,
  onSave
}) => {
    return (
        <Dialog
          open={open}
          PaperProps={{
            style: {
              background: "#fff",
              padding: "24px",
              margin: "0px",
              borderRadius: "10px",
              boxShadow: "0 4px 16px 0 rgba(0, 0, 0, 0.08)",
              border: "solid 1px #f4f5f6",
              width: "960px",
              height: "auto"
            }
          }}
        >
          {/* TITLE */}
          <DialogTitle
            sx={{
              display: "flex",
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "0px",
              margin: "0px 0px 14px 0px"
            }}
          >
            <div className="dialog_title_left">
              <div className="dialog_title_box" style={{ width: "8px" }} />
              <p className="dialog_title_text" style={{ fontFamily: "Inter", color: "#101623" }}>
                Edit Shift Timings
              </p>
            </div>
            <div className="dialog_title_right" onClick={onClose} style={{ cursor: "pointer" }}>
              <img src={Cross1} alt="close" />
            </div>
          </DialogTitle>

          {/* CONTENT */}
          <DialogContent
            sx={{
              padding: "0px",
              margin: "0px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "center",
              marginBottom: "20px"
            }}
          >
            <div className="dialog_line" />

            {/* SHIFT A */}
            <div className="shift_timings" style={{ marginTop: "20px" }}>
              <p style={{ fontWeight: 600, fontSize: 16, color: "#101623" }}>Shift A:</p>

              <div style={{ display: "flex", gap: "10px", alignItems: "center", marginTop: "12px" }}>
                <p>From:</p>
                <input
                  type="time"
                  value={shiftData[0]?.from_time}
                  onChange={(e) =>
                    setShiftData([
                      {
                        ...shiftData[0],
                        from_time: e.target.value
                      },
                      shiftData[1]
                    ])
                  }
                  style={inputStyle}
                />

                <p>To:</p>
                <input
                  type="time"
                  value={shiftData[0]?.to_time}
                  onChange={(e) =>
                    setShiftData([
                      {
                        ...shiftData[0],
                        to_time: e.target.value
                      },
                      shiftData[1]
                    ])
                  }
                  style={inputStyle}
                />
              </div>
            </div>

            {/* SHIFT B */}
            <div className="shift_timings">
              <p style={{ fontWeight: 600, fontSize: 16, color: "#101623" }}>Shift B:</p>

              <div style={{ display: "flex", gap: "10px", alignItems: "center", marginTop: "12px" }}>
                <p>From:</p>
                <input
                  type="time"
                  value={shiftData[1]?.from_time}
                  onChange={(e) =>
                    setShiftData([
                      shiftData[0],
                      {
                        ...shiftData[1],
                        from_time: e.target.value
                      }
                    ])
                  }
                  style={inputStyle}
                />

                <p>To:</p>
                <input
                  type="time"
                  value={shiftData[1]?.to_time}
                  onChange={(e) =>
                    setShiftData([
                      shiftData[0],
                      {
                        ...shiftData[1],
                        to_time: e.target.value
                      }
                    ])
                  }
                  style={inputStyle}
                />
              </div>
            </div>
          </DialogContent>

          {/* ACTIONS */}
          <DialogActions
            sx={{
              padding: "0px",
              display: "flex",
              flexDirection: "row",
              gap: "12px",
              margin: "0px"
            }}
          >
            <button type="button" className="config_cancel_button" onClick={onClose}>
              Cancel
            </button>

            <button
              type="button"
              className="config_submit_button"
              style={{ backgroundColor: "#395dab", color: "#fff" }}
              onClick={onSave}
            >
              Save Changes
            </button>
          </DialogActions>
        </Dialog>
    );
};

const inputStyle = {
  border: "1px solid black",
  fontSize: "15px",
  marginLeft: "10px",
  padding: "5px",
  width: "100px",
  borderRadius: "5px"
};

export default EditShiftDialog;
