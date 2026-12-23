import "./Popup.css";
import Button from "../buttons/Button.js";
import useROS from "../../hooks/useRos.js";
import { BoxHeader } from "../cards/Card.js";
import { useState } from "react";
import Input from "../input/Input.js";
import defectLabels from "../../utils/defect_labels.json"

export default function Popup({
  popUp,
  inputData,
  title,
  handleKeyChange,
  handleCancel,
  handleClear,
  handleLoad,
  inputErrors,
  handleFunc,
  message,
  // handleAddInput,
  // handleDeleteInput
}) {
  const {
    publishGuideValue,
    publishGuideHome,
    publishArmValue,
    publishArmHome,
    publishPitchValue,
  } = useROS();

  const [canClick, setCanClick] = useState(true);
  const formatTime = (t) => {
    if (!t) return "--";
    return new Date(t).toLocaleString();
  };

  return (
    <>
      {popUp ? (
        <div className="popup_main">
          <div className="popup_main_header">
            <BoxHeader title={title} handleFunc={handleFunc} />
            <button
              type="button"
              className="popup_main_header_close"
              onClick={handleCancel}
            >
              X
            </button>
          </div>
          <div className="popup_main_line"></div>
          <div className="popup_main_body">
            {(title === "NEW RECIPE CREATION"  || title === "Edit Recipe")? (
              <>
                {" "}
                <div className="popup_main_body_inputs">
                  <p>GUIDE DISTANCE (mm)</p>
                  <div className="popup_main_body_inputs_input_1">
                    <div className="popup_main_body_input_field_main">
                      <input
                        type="number"
                        className="popup_main_body_inputs_input_field"
                        value={inputData?.guide_distance || ""}
                        placeholder="Enter Guide Distance"
                        onChange={(e) =>
                          handleKeyChange("guide_distance", e.target.value, 299)
                        }
                      />
                      {inputErrors?.guide_distance && (
                        <p className="popup_main_error_text">
                          {inputErrors?.guide_distance}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
                <div className="popup_main_body_inputs">
                  <p>ARM POSITION (Deg)</p>
                  <div className="popup_main_body_inputs_input_1">
                    <div className="popup_main_body_input_field_main">
                      <input
                        type="number"
                        className="popup_main_body_inputs_input_field"
                        value={inputData?.arm_position || ""}
                        placeholder="Enter Arm Position"
                        onChange={(e) =>
                          handleKeyChange("arm_position", e.target.value, 90)
                        }
                      />
                      {inputErrors?.arm_position && (
                        <p className="popup_main_error_text">
                          {inputErrors?.arm_position}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
                <div className="popup_main_body_inputs">
                  <p>PITCH DISTANCE (mm)</p>
                  <div className="popup_main_body_inputs_input_1">
                    <div className="popup_main_body_input_field_main">
                      <input
                        type="number"
                        className="popup_main_body_inputs_input_field"
                        value={inputData?.pitch_distance || ""}
                        placeholder="Enter Pitch Distance"
                        onChange={(e) =>
                          handleKeyChange(
                            "pitch_distance",
                            e.target.value,
                            9999
                          )
                        }
                      />
                      {inputErrors?.pitch_distance && (
                        <p className="popup_main_error_text">
                          {inputErrors?.pitch_distance}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
                <div className="popup_main_body_inputs">
                  <p>PART NAME</p>
                  <div className="popup_main_body_inputs_input_1">
                    <div className="popup_main_body_input_field_main">
                      <input
                        type="text"
                        // readOnly={title === "Edit Recipe" ? true : false}
                        className="popup_main_body_inputs_input_field"
                        value={inputData?.part_name || ""}
                        placeholder="Enter Part Name"
                        onChange={(e) =>
                          handleKeyChange("part_name", e.target.value)
                        }
                      />
                      {inputErrors?.part_name && (
                        <p className="popup_main_error_text">
                          {inputErrors?.part_name}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
                <Input title="DEFECTS"  onChangeKey="defects" handleKeyChange={handleKeyChange} source="defects" value={inputData?.defects}
                  type="select" mode="multiple" className="popup_main_body_inputs"  placeholder="Select Defects" optionsData={defectLabels} />
              </>
            ) : title === "Error" ? (
              <div className="popup_error_warning_main">

                <div className="popup_error_warning_main_child cause">
                  <p className="popup_error_title">{message?.name}</p>

                  <p><b>CAUSE:</b></p>
                  {message?.description?.cause?.length ? (
                    message.description.cause.map((item, index) => (
                      <p key={index}>
                        {index + 1}. {item}
                      </p>
                    ))
                  ) : (
                    <p>--</p>
                  )}
                </div>

                <div className="popup_error_warning_main_child remedy">
                  <p><b>REMEDY:</b></p>
                  {message?.description?.remedy?.length ? (
                    message.description.remedy.map((item, index) => (
                      <p key={index}>
                        {index + 1}. {item}
                      </p>
                    ))
                  ) : (
                    <p>--</p>
                  )}
                </div>

                <div className="popup_error_warning_main_child time">
                  <p><b>Occurred Time:</b> {formatTime(message?.occurred_time)}</p>
                  <p><b>Reset Time:</b> {formatTime(message?.reset_time)}</p>
                </div>

              </div>

            ) : null}

            {/* <button className="popup_main_body_button ok_button" onClick={handleAddInput}>+ Add Camera</button> */}
            {/* <Input title="DEFECTS"  onChangeKey="defects" handleKeyChange={handleKeyChange} source="defects" value={inputData?.defects}  type="select" mode="multiple" className="popup_main_body_inputs"  placeholder="Select Defects" optionsData={defectsOptions} /> */}
          </div>
          {(title === "NEW RECIPE CREATION" || title === "Edit Recipe") && (
            <div className="popup_main_body_buttons">
              <Button
                title="CANCEL"
                className="popup_main_body_button cancel_button"
                type="button"
                handleFunc={handleCancel}
              />
              <Button
                title="CLEAR"
                className="popup_main_body_button clear_button"
                type="button"
                handleFunc={handleClear}
              />
              <Button
                title={title === "Edit Recipe" ? "EDIT RECIPE" : "SAVE RECIPE"}
                className="popup_main_body_button ok_button"
                type="button"
                handleFunc={handleLoad}
              />
            </div>
          )}

        </div>
      ) : null}
    </>
  );
}
