import './Button.css'
import { SignoutSvg, SearchSvg} from '../svgicons/SvgIcons.js'
export default function Button({title,className,handleFunc,type}) {
  return (
    <button
        type={type}
        className={className}
        onClick={handleFunc}
    >
        {title}
    </button>
  )
}

export function SignoutButton({title,handleFunc}) {
  return (
      <div className="signout_button" onClick={handleFunc}>
        <SignoutSvg />
        <p className='text-xl text-red-500'>{title}</p>
      </div>
  )
}

export function SearchButton({value,handleChange}){
  return (
    <div className="search_button">
      <SearchSvg />
      <input type='text' className='search_button_input' placeholder='Search' value={value} onChange={(e)=>handleChange(e.target.value)} />
    </div>
  )
}

export function CommonButton({title,svg,handleFunc,popupTitle}){
  return (
    <div className="export_button" style={{borderColor: title === 'CSV' ? ' #36b37e' : title==='PDF' ? '#ff5630': null, backgroundColor: (title!=='CSV' && title!=='PDF') ? '#395dab' : '#fff', minWidth: (title!=='CSV' && title!=='PDF') ? '76px': null, height: (title!=='CSV' && title!=='PDF') ? '42px': null}}
      onClick={() => handleFunc(popupTitle)}>
      {svg}
      <p style={{color: title === 'CSV' ? ' #36b37e' : title === 'PDF' ? '#ff5630': "#fff", fontSize: (title!=='CSV' && title!=='PDF') ? '16px': null}}>{(title === 'CSV' || title === 'PDF') ?`Export ${title}` : title}</p>
    </div>
  )
}
