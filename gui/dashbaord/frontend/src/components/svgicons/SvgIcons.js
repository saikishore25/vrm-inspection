export function SignoutSvg() {
    return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M16.314 8.063 20.25 12l-3.936 3.938M9.75 12h10.497M9.75 20.25H4.5a.75.75 0 0 1-.75-.75v-15a.75.75 0 0 1 .75-.75h5.25" stroke="#FF5630" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    )
}

export function SearchSvg() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M9.063 15.625a6.562 6.562 0 1 0 0-13.125 6.562 6.562 0 0 0 0 13.125zM13.703 13.703 17.5 17.5" stroke="#707784" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    )
}

export function RefreshSvg() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" width="25" height="25" viewBox="0 0 30 30">
            <path d="M 15 3 C 12.031398 3 9.3028202 4.0834384 7.2070312 5.875 A 1.0001 1.0001 0 1 0 8.5058594 7.3945312 C 10.25407 5.9000929 12.516602 5 15 5 C 20.19656 5 24.450989 8.9379267 24.951172 14 L 22 14 L 26 20 L 30 14 L 26.949219 14 C 26.437925 7.8516588 21.277839 3 15 3 z M 4 10 L 0 16 L 3.0507812 16 C 3.562075 22.148341 8.7221607 27 15 27 C 17.968602 27 20.69718 25.916562 22.792969 24.125 A 1.0001 1.0001 0 1 0 21.494141 22.605469 C 19.74593 24.099907 17.483398 25 15 25 C 9.80344 25 5.5490109 21.062074 5.0488281 16 L 8 16 L 4 10 z"></path>
        </svg>
    )
}

export function LeftArrowSvg({handleFunc,title,status}) {
    return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" onClick={status === "not-allowed" ? undefined : () => handleFunc('prev')}
         style={{cursor: status === "not-allowed" ? "not-allowed" : "pointer",opacity:status === "not-allowed" ? "0.2" : "1"}}>
            <path d="M10 13 5 8l5-5" stroke={title === "datepicker" ? "#3B4453" :  "#707784" } strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    )
}

export function RightArrowSvg({handleFunc,title,status}) {
    return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" onClick={status === "not-allowed" ? undefined : () => handleFunc('next')}
         style={{cursor: status === "not-allowed" ? "not-allowed" : "pointer",opacity:status === "not-allowed" ? "0.2" : "1"}}>
            <path d="m6 3 5 5-5 5" stroke={title === "datepicker" ? "#3B4453" :"#707784" } strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    )
}

export function BatteriesSvg() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 512 512">
          <path fill="#2250b0" d="M80 96c0-17.7 14.3-32 32-32h64c17.7 0 32 14.3 32 32l96 0c0-17.7 14.3-32 32-32h64c17.7 0 32 14.3 32 32h16c35.3 0 64 28.7 64 64V384c0 35.3-28.7 64-64 64H64c-35.3 0-64-28.7-64-64V160c0-35.3 28.7-64 64-64l16 0zm304 96c0-8.8-7.2-16-16-16s-16 7.2-16 16v32H320c-8.8 0-16 7.2-16 16s7.2 16 16 16h32v32c0 8.8 7.2 16 16 16s16-7.2 16-16V256h32c8.8 0 16-7.2 16-16s-7.2-16-16-16H384V192zM80 240c0 8.8 7.2 16 16 16h96c8.8 0 16-7.2 16-16s-7.2-16-16-16H96c-8.8 0-16 7.2-16 16z"/>
        </svg>
    )
}

export function OkSvg() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="m16.875 5.625-8.75 8.75-4.375-4.374" stroke="#36B37E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    )
}

export function NgSvg() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="m15.625 4.375-11.25 11.25M15.625 15.625 4.375 4.375" stroke="#FF5630" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    )
}

export function DefectsSvg() {
    return (
        <svg width="20" height="17" viewBox="0 0 20 17" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M18.77 13.54 11.938 1.673a2.245 2.245 0 0 0-3.876 0L1.23 13.54a2.144 2.144 0 0 0 0 2.165 2.213 2.213 0 0 0 1.938 1.108h13.664a2.212 2.212 0 0 0 2.23-2.19c.001-.38-.1-.754-.292-1.083zm-1.625 1.226a.349.349 0 0 1-.312.171H3.168a.349.349 0 0 1-.312-.171.278.278 0 0 1 0-.292L9.688 2.61a.373.373 0 0 1 .624 0l6.832 11.865a.278.278 0 0 1 .001.292zM9.063 9.625v-2.5a.937.937 0 1 1 1.874 0v2.5a.937.937 0 1 1-1.874 0zm2.187 3.125a1.25 1.25 0 1 1-2.501 0 1.25 1.25 0 0 1 2.501 0z" fill="#FFAB00"/>
        </svg>
    )
}

export function OverviewSvg() {
    return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="m20.005 10.277-7.501-6.819a.75.75 0 0 0-1.01 0l-7.499 6.819a.75.75 0 0 0-.245.555V19.5a.75.75 0 0 0 .75.75h15a.75.75 0 0 0 .75-.75v-8.668a.75.75 0 0 0-.245-.555z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    )
}

export function AnalyticsSvg() {
    return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="m21.75 5.25-9 9L9 10.5l-6.75 6.75" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M21.75 11.25v-6h-6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    )
}

export function ReportsSvg() {
    return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M7.125 9.75h9.75M7.125 12.75h9.75M3 19.5V5.25a.75.75 0 0 1 .75-.75h16.5a.75.75 0 0 1 .75.75V19.5L18 18l-3 1.5-3-1.5-3 1.5L6 18l-3 1.5z"  strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>     
    )    
}

export function ConfigureSvg() {
    return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z"  strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M17.218 6.102c.24.212.467.44.68.68l2.561.365a9.69 9.69 0 0 1 .953 2.303l-1.552 2.07s.02.64 0 .96l1.553 2.07a9.687 9.687 0 0 1-.954 2.302l-2.561.366s-.44.467-.68.68l-.366 2.561a9.69 9.69 0 0 1-2.302.953l-2.07-1.552c-.32.02-.64.02-.96 0l-2.07 1.553a9.688 9.688 0 0 1-2.302-.954l-.366-2.56a7.927 7.927 0 0 1-.68-.68l-2.562-.367a9.691 9.691 0 0 1-.952-2.302l1.552-2.07s-.02-.64 0-.96L2.587 9.45a9.691 9.691 0 0 1 .954-2.302l2.56-.366c.213-.24.44-.467.68-.68l.366-2.562a9.69 9.69 0 0 1 2.303-.952l2.07 1.552c.32-.02.64-.02.96 0l2.07-1.553a9.69 9.69 0 0 1 2.302.954l.366 2.56z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    )
}

export function PdfSvg() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="24px" height="24px" fill='#d44828'>
            <path d="M0 64C0 28.7 28.7 0 64 0L224 0l0 128c0 17.7 14.3 32 32 32l128 0 0 144-208 0c-35.3 0-64 28.7-64 64l0 144-48 0c-35.3 0-64-28.7-64-64L0 64zm384 64l-128 0L256 0 384 128zM176 352l32 0c30.9 0 56 25.1 56 56s-25.1 56-56 56l-16 0 0 32c0 8.8-7.2 16-16 16s-16-7.2-16-16l0-48 0-80c0-8.8 7.2-16 16-16zm32 80c13.3 0 24-10.7 24-24s-10.7-24-24-24l-16 0 0 48 16 0zm96-80l32 0c26.5 0 48 21.5 48 48l0 64c0 26.5-21.5 48-48 48l-32 0c-8.8 0-16-7.2-16-16l0-128c0-8.8 7.2-16 16-16zm32 128c8.8 0 16-7.2 16-16l0-64c0-8.8-7.2-16-16-16l-16 0 0 96 16 0zm80-112c0-8.8 7.2-16 16-16l48 0c8.8 0 16 7.2 16 16s-7.2 16-16 16l-32 0 0 32 32 0c8.8 0 16 7.2 16 16s-7.2 16-16 16l-32 0 0 48c0 8.8-7.2 16-16 16s-16-7.2-16-16l0-64 0-64z"/>
        </svg>
    )
}

export function CsvSvg() {
    return (
        <svg className="csv-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24px" height="24px" fill="none">
            <path d="M6 2a2 2 0 0 0-2 2v16c0 1.1.9 2 2 2h12a2 2 0 0 0 2-2V8l-6-6H6z" fill="#38A169"/> 
            <path d="M13 2v6h6L13 2z" fill="#2F855A"/>
            <text x="12" y="16.5" fontSize="5" fontFamily="Arial, sans-serif" fill="white" textAnchor="middle" fontWeight="bold">
            CSV
            </text>
        </svg>
    )
}

export function EditSvg() {
    return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5.793 13.5H3a.5.5 0 0 1-.5-.5v-2.793a.5.5 0 0 1 .146-.354l7.5-7.5a.5.5 0 0 1 .708 0l2.792 2.793a.5.5 0 0 1 0 .707l-7.5 7.5a.502.502 0 0 1-.353.147zM8.5 4 12 7.5M5.968 13.468l-3.436-3.436" stroke="#988b17ff" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    )
}

export function AddSvg() {
    return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M2.5 8h11M8 2.5v11" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    )
}

export function DeleteSvg(){
    return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M13.5 3h-11a.75.75 0 0 0 0 1.5h.25V13A1.25 1.25 0 0 0 4 14.25h8A1.25 1.25 0 0 0 13.25 13V4.5h.25a.75.75 0 1 0 0-1.5zm-1.75 9.75h-7.5V4.5h7.5v8.25zm-7-11.5A.75.75 0 0 1 5.5.5h5a.75.75 0 1 1 0 1.5h-5a.75.75 0 0 1-.75-.75z" fill="#FF5630"/>
        </svg>
    )
}

export function BackArrowSvg({handleFunc}) {
    return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" onClick={handleFunc} style={{cursor: "pointer"}}>
            <path d="M21.375 12a1.125 1.125 0 0 1-1.125 1.125H6.469l4.83 4.83a1.127 1.127 0 0 1-1.594 1.593l-6.75-6.75a1.125 1.125 0 0 1 0-1.594l6.75-6.75a1.127 1.127 0 0 1 1.594 1.594l-4.83 4.827H20.25A1.125 1.125 0 0 1 21.375 12z" fill="#101623"/>
        </svg>
    )
}

export function OpenEyeSvg() {
    return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path fillRule="evenodd" clipRule="evenodd" d="M12 6c-4.09 0-7.585 2.488-9 6 1.415 3.512 4.91 6 9 6s7.584-2.488 9-6c-1.416-3.512-4.91-6-9-6zm0 10c-2.258 0-4.09-1.792-4.09-4S9.741 8 12 8s4.09 1.792 4.09 4-1.832 4-4.09 4zm0-6.4c-1.358 0-2.455 1.072-2.455 2.4 0 1.328 1.097 2.4 2.455 2.4s2.454-1.072 2.454-2.4c0-1.328-1.096-2.4-2.454-2.4z" fill="#898989"/>
        </svg>
    )
}

export function ClosedEyeSvg() {
    return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M2 2L22 22" stroke="#898989" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M6.71277 6.7226C3.66479 8.79527 2 12 2 12C2 12 5.63636 19 12 19C14.0503 19 15.8174 18.2734 17.2711 17.2884M11 5.05822C11.3254 5.02013 11.6588 5 12 5C18.3636 5 22 12 22 12C22 12 21.3082 13.3317 20 14.8335" stroke="#898989" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M14 14.2362C13.4692 14.7112 12.7684 15.0001 12 15.0001C10.3431 15.0001 9 13.657 9 12.0001C9 11.1764 9.33193 10.4303 9.86932 9.88818" stroke="#898989" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    )
}

export function PercentSvg() {
    return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="m14.288 3.037-11.25 11.25a.94.94 0 1 1-1.328-1.328l11.25-11.25a.94.94 0 1 1 1.328 1.328zm-12.56 3.11A3.125 3.125 0 1 1 6.15 1.728a3.125 3.125 0 0 1-4.422 4.417zm.96-2.21a1.25 1.25 0 1 0 2.5.002 1.25 1.25 0 0 0-2.5-.002zm12.5 8.126a3.125 3.125 0 1 1-6.25 0 3.125 3.125 0 0 1 6.25 0zm-1.876 0a1.24 1.24 0 0 0-.366-.885 1.25 1.25 0 1 0 .367.884z" fill="#FF5630"/>
        </svg>
    )
}

export function ListSvg() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" 
            viewBox="0 0 24 24" 
            width="24" 
            height="24" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2" 
            strokeLinecap="round" 
            strokeLinejoin="round">
        <line x1="8" y1="6" x2="21" y2="6"/>
        <line x1="8" y1="12" x2="21" y2="12"/>
        <line x1="8" y1="18" x2="21" y2="18"/>
        <circle cx="3" cy="6" r="1"/>
        <circle cx="3" cy="12" r="1"/>
        <circle cx="3" cy="18" r="1"/>
        </svg>
    )
}