import { Select } from "antd";
import { DeleteSvg } from "../svgicons/SvgIcons";
import './input.css';

export default function Input({source,mode, type, inputClassName,title,allowFunc, className, value, placeholder, onChangeKey, optionsData , errorValue,handleKeyChange}) {
  
  return (
    <div className={className}>
        <p>{title}</p>
        {type === "select" ? <Select
            style={{ borderRadius: "8px",maxHeight:'100%', border:'solid 1px #d3d6da' }}
            mode={mode}
            showSearch
            allowClear
            value={value}
            placeholder={placeholder}
            optionFilterProp="label"
            onChange={(value) => handleKeyChange(onChangeKey, value)}
            options={optionsData?.map((item, index) => ({
            key: index,
            value: typeof item === "object" ? item.value : item,
            label: typeof item === "object" ? item.label : item,
            }))}
        /> : type === "text" ? 
        (allowFunc ? <input
            type={type}
            placeholder={placeholder}
            value={value || ''}
            className={inputClassName}
            onChange={(e) => {handleKeyChange(onChangeKey, e.target.value)}}
        /> : <input
            type={type}
            placeholder={placeholder}
            value={value || ''}
            className={inputClassName}
            readOnly
        />) : <input
            type={type}
            min="0"
            step="1"
            placeholder={placeholder}
            value={value || ''}
            className={inputClassName}
            onChange={(e) => {handleKeyChange(onChangeKey, e.target.value)}}
        />}
        {errorValue && (
            <p className="popup_main_error_text">*{errorValue}</p>
        )}
    </div>
  )
}
