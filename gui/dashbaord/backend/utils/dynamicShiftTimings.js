const { getShiftTiming } = require("../services/configServices");

const addDays = (d, days) => {
    const newDate = new Date(d);
    newDate.setDate(newDate.getDate() + days);
    return newDate.toISOString().split("T")[0];
};

const getStartAndTimings = async (fromDate, toDate, shift) => {
    // console.log(fromDate, toDate, shift, "Dynamic Shifts Input");

    const shiftsdata = await getShiftTiming();

    let startTime, endTime;

    if(shift == 0){

        const firstShift = shiftsdata[0];
        const lastShift = shiftsdata[shiftsdata.length - 1];

        startTime = `${fromDate} ${firstShift.from_time}:00`;

        let endDate = toDate;

        if(lastShift.to_time < lastShift.from_time) {
            endDate = addDays(endDate, 1);
        }

        endTime = `${endDate} ${lastShift.to_time}:00`;

        return { startTime, endTime };
    }

    const selectedShift = shiftsdata.find(
        s => String(s.id) === String(shift)
    );

    // console.log("Seletect ", selectedShift)

    if(!selectedShift){

        // console.log("shift", shift)
        throw new Error(`Shift ${shift} not found`);
    }

    let startDate = fromDate;
    let endDate = toDate;

    if(selectedShift.to_time < selectedShift.from_time){

        endDate = addDays(endDate, 1);
    }

    startTime = `${startDate} ${selectedShift.from_time}:00`;
    endTime = `${endDate} ${selectedShift.to_time}:00`;

    return { startTime, endTime };
};


const interval = async()=> {
    const shiftsdata = await getShiftTiming();
    const lastShift = shiftsdata?.[shiftsdata?.length - 1];
    const to_time = lastShift?.to_time; 
    const [hours, minutes] = to_time?.split(":").map(Number);
    const totalMinutes = hours * 60 + minutes;
    // console.log(totalMinutes); 
    return totalMinutes;
}

module.exports = {
    getStartAndTimings,
    interval
};