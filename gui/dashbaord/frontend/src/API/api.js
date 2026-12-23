import axios from "axios";


export const fetchRecordWise = async (data) => {
            try {
                const res = await axios.post(`http://localhost:5000/api/overview/records`,data).catch(err => console.log(err))
                return res;
            } catch (error) {
                
            }
}

export const fetchInspectedRecordsWise = async (data) => {
    try {
        const res = await axios.post(`http://localhost:5000/api/overview/inspectedrecords`,data);
        return res;
    } catch (error) {
        
    }
}

export const fetchSuccessfulInspectedRecordWise = async (data) => {
    try {
        const res = await axios.post(`http://localhost:5000/api/overview/successfulinspectedrecords`,data);
        return res;
    } catch (error) {
        
    }
}

export const fetchDefectInspectedRecordWise = async (data) => {
    try {
        const res = await axios.post(`http://localhost:5000/api/overview/defectinspectedrecords`,data);
        console.log(JSON.stringify(res));
        return res;
    } catch (error) {
        
    }
}

export const fetchFailedInspectionWise = async (data) => {
    try {
        const res = await axios.post(`http://localhost:5000/api/overview/failedmodels`,data);
        return res;
    } catch (error) {
        
    }
}

export const fetchDefectInspectionWise = async (data) => {
    try {
        const res = await axios.post(`http://localhost:5000/api/overview/DefectPartTypesWise`,data);
        return res;
    } catch (error) {
        
    }
}

export const fetchReportsInspections = async (data) => {
    try {
        const res = await axios.post(`http://localhost:5000/api/reports/generate`,data);
        return res;
    } catch (error) {
        
    }
}

export const fetchDetailedView = async (data) => {
        try {
            const res = await axios.post(`http://localhost:5000/api/reports/getDetailedView`,data);
            return res;
        } catch (error) {
            
        }
}

export const fetchCSVhandledData = async (data) => {
        try {
            const res = await axios.post(`http://localhost:5000/api/reports/handleCSVfiledata`,data);
            return res;
        } catch (error) {
            
        }
}


export const fetchChildParts = async () => {
    try {
        const res = await axios.get(`http://localhost:5000/api/reports/getAllParts`);
        return res;
    } catch (error) {
        
    }
}


export const handleInspectedData = async (data) => {
    try {
        const res = await axios.post(`http://localhost:5000/api/reports/getDetailedView`,data);
        return res;
    } catch (error) {
        
    }
}

export const handleModelInspectedData = async (data) => {
    try {
        const res = await axios.post(`http://localhost:5000/api/reports/getModelDetailedView`,data);
        return res;
    } catch (error) {
        
    }
}


export const resultMapping = {
        "0": "INCORRECT PART",
        "1": "SUCCESS",
        "2": "MISSING",
        "3": "FLIP",
        "4": "INCORRECT POSITION",
        "5": "NOT EVALUATED",
}