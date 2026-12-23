import React from "react";
import { Dialog, DialogTitle, DialogContent, DialogActions } from "@mui/material";
import Cross1 from "../images/Cross1.svg";

const EditCameraSerialDialog = ({
  open,
  serialNumber,
  setSerialNumber,
  onSave,
  onCancel
}) => {
  return (
    <Dialog
      open={open}
      maxWidth={false}
      PaperProps={{
        style: {
          background: "#fff",
          padding: "26px",
          borderRadius: "10px",
          boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
          border: "1px solid #f4f5f6",
          width: "420px",
          maxHeight: "80vh",
          display: "flex",
          flexDirection: "column"
        }
      }}
    >
      {/* ===== TITLE ===== */}
      <DialogTitle
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "0px",
          marginBottom: "14px"
        }}
      >
        <div className="dialog_title_left">
          <div className="dialog_title_box" style={{ width: "8px" }} />
          <p
            className="dialog_title_text"
            style={{ fontFamily: "Inter", color: "#101623" }}
          >
            Edit Camera Serial Numbers
          </p>
        </div>

        <div
          className="dialog_title_right"
          onClick={onCancel}
          style={{ cursor: "pointer" }}
        >
          <img src={Cross1} alt="close" />
        </div>
      </DialogTitle>

      {/* ===== DIVIDER ===== */}
      <div className="dialog_line" />

      {/* ===== CONTENT ===== */}
      <DialogContent
        sx={{
          padding: "12px 0 0 0",
          margin: "0px",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
          overflowY: "auto"
        }}
      >
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
          const key = `camera_${num}`;

          return (
            <div key={key} className="search_head_div" style={{ width: "100%" }}>
              <p className="serach_head_text_status">
                Camera - {num}
              </p>

              <input
                type="text"
                className="search_input"
                placeholder={`Enter Camera - ${num} Serial Number`}
                value={serialNumber?.[key] || ""}
                onChange={(e) =>
                  setSerialNumber((prev) => ({
                    ...prev,
                    [key]: e.target.value
                  }))
                }
                style={{ width: "100%" }}
              />
            </div>
          );
        })}
      </DialogContent>

      {/* ===== ACTIONS ===== */}
      <DialogActions
        sx={{
          padding: "16px 0 0 0",
          display: "flex",
          gap: "12px",
          justifyContent: "flex-end"
        }}
      >
        <button
          type="button"
          className="config_cancel_button"
          onClick={onCancel}
        >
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

export default EditCameraSerialDialog;
