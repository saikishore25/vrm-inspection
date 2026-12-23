import React, { useState, useMemo, useEffect, useRef } from "react";
import { Modal } from "antd";
import {
    RotateLeftOutlined,
    RotateRightOutlined,
    SwapOutlined,
    ZoomInOutlined,
    ZoomOutOutlined,
} from "@ant-design/icons";

const ZoomableImageWithBoundingBoxes = ({
    open,
    onClose,
    imageSrc,
    parts,
    boundingBoxes = {},
    positionBoxes = {},
}) => {

    // =====================================
    // COLORS
    // =====================================

    // console.log("Position Boxes: ", positionBoxes)
    // console.log("Bounding Boxes: ", boundingBoxes)
    const CLASS_COLORS = {
        hole: "#00eaff",
        nut: "#ff9f1c",
        weld_spot: "#2aff00",
        stud: "#ff2efc",
        c_shape: "#845ec2",
        nut_backside: "#ff6f91",
        stud_backside: "#ff9671",
        dent: "#ffc75f",
        scratch: "#f9f871",
    };

    const imgRef = useRef(null);


    // =====================================
    // VIEW CONTROLS
    // =====================================

    const [scale, setScale] = useState(1);
    const [rotation, setRotation] = useState(0);
    const [flipX, setFlipX] = useState(false);
    const [flipY, setFlipY] = useState(false);


    // =====================================
    // IMAGE SIZE
    // =====================================

    const [naturalSize, setNaturalSize] = useState({ w: 1, h: 1 });
    const [renderedSize, setRenderedSize] = useState({ w: 1, h: 1 });


    // =====================================
    // FILTERS
    // =====================================

    const [filters, setFilters] = useState(() => {
        const f = {};
        parts.forEach((p) => (f[p.key] = "all"));
        return f;
    });


    // =====================================
    // DRAG
    // =====================================

    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const dragStart = useRef({ x: 0, y: 0 });


    // =====================================
    // PARSE VISION BOXES
    // =====================================

    const parsedVisionBoxes = useMemo(() => {

        const final = [];

        Object.entries(boundingBoxes || {}).forEach(([cls, entry]) => {

            if (!entry) return;

            Object.entries(entry).forEach(([status, boxes]) => {

                // boxes?.forEach((box) => {
                (Array.isArray(boxes) ? boxes : boxes && typeof boxes === "object" ? [boxes] : []).forEach((box) => {

                    final.push({
                        ...box,
                        class: cls,
                        status, // ok | ng
                        source: "vision",
                    });

                });

            });

        });

        return final;

    }, [boundingBoxes]);


    // =====================================
    // PARSE POSITION NG BOXES
    // =====================================

    const parsedPositionNg = useMemo(() => {

        const final = [];

        Object.entries(positionBoxes || {}).forEach(([cls, entry]) => {

            // entry?.ng?.forEach((box) => {
            (Array.isArray(entry?.ng)
                ? entry.ng
                : entry?.ng && typeof entry?.ng === "object"
                    ? [entry.ng]
                    : []
            ).forEach((box) => {

                final.push({
                    ...box,
                    class: cls,
                    status: "ng",
                    source: "position",
                });

            });

        });

        return final;

    }, [positionBoxes]);


    // =====================================
    // FILTER VISION
    // =====================================

    const filteredVisionBoxes = useMemo(() => {

        return parsedVisionBoxes.filter((box) => {

            const f = filters[box.class];
            return f === "all" || f === box.status;

        });

    }, [parsedVisionBoxes, filters]);


    // =====================================
    // FILTER POSITION (ALWAYS NG)
    // =====================================

    const filteredPositionBoxes = useMemo(() => {

        return parsedPositionNg.filter((box) => {

            const f = filters[box.class];
            return f === "all" || f === "ng";

        });

    }, [parsedPositionNg, filters]);


    // =====================================
    // DRAG HANDLERS
    // =====================================

    const handleMouseDown = (e) => {

        setIsDragging(true);

        dragStart.current = {
            x: e.clientX - position.x,
            y: e.clientY - position.y,
        };

    };

    const handleMouseMove = (e) => {

        if (!isDragging) return;

        setPosition({
            x: e.clientX - dragStart.current.x,
            y: e.clientY - dragStart.current.y,
        });

    };

    const handleMouseUp = () => setIsDragging(false);


    // =====================================
    // IMAGE LOAD
    // =====================================

    const handleImageLoad = () => {

        if (!imgRef.current) return;

        setNaturalSize({
            w: imgRef.current.naturalWidth,
            h: imgRef.current.naturalHeight,
        });

        setRenderedSize({
            w: imgRef.current.clientWidth,
            h: imgRef.current.clientHeight,
        });

    };


    // =====================================
    // RESET
    // =====================================

    useEffect(() => {

        if (!open) return;

        setScale(1);
        setRotation(0);
        setFlipX(false);
        setFlipY(false);
        setPosition({ x: 0, y: 0 });

    }, [open]);


    useEffect(() => {

        setScale(1);
        setRotation(0);
        setFlipX(false);
        setFlipY(false);
        setPosition({ x: 0, y: 0 });

    }, [imageSrc]);


    // =====================================
    // GLASS
    // =====================================

    const glass = {
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        background: "rgba(255,255,255,0.12)",
        border: "1px solid rgba(255,255,255,0.25)",
        borderRadius: "18px",
        boxShadow: "0 8px 32px rgba(0,0,0,0.45)",
    };


    // =====================================
    // RENDER
    // =====================================

    // console.log("Filtered Vision Boxes: ", filteredVisionBoxes)
    // console.log("Filtered Position Boxes: ", filteredPositionBoxes)
    // console.log("Parsed Vision Boxes: ", parsedVisionBoxes)
    // console.log("Parsed Position Boxes: ", parsedPositionNg)
    return (
        <Modal
            open={open}
            footer={null}
            onCancel={onClose}
            centered
            width="98%"
            styles={{
                mask: {
                    background: "rgba(0,0,0,0.55)",
                    backdropFilter: "blur(10px)",
                },
                content: {
                    background: "transparent",
                    boxShadow: "none",
                    padding: 0,
                },
                body: {
                    padding: 0,
                    height: "90vh",
                    display: "flex",
                    gap: 15,
                    background: "transparent",
                },
            }}
        >

            {/* IMAGE AREA */}
            <div className="flex-1 flex justify-center items-center relative">

                <div
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                    style={{
                        position: "relative",
                        cursor: isDragging ? "grabbing" : "grab",
                        transform: `
              translate(${position.x}px, ${position.y}px)
              scale(${scale})
              rotate(${rotation}deg)
              scaleX(${flipX ? -1 : 1})
              scaleY(${flipY ? -1 : 1})
            `,
                        transformOrigin: "center center",
                    }}
                >

                    {/* IMAGE */}
                    <img
                        ref={imgRef}
                        onLoad={handleImageLoad}
                        src={imageSrc}
                        alt=""
                        style={{
                            maxHeight: "80vh",
                            borderRadius: 12,
                            display: "block",
                            pointerEvents: "none",
                        }}
                    />


                    {/* BOX LAYER */}
                    <div
                        style={{
                            position: "absolute",
                            top: 0,
                            left: 0,
                            width: renderedSize.w,
                            height: renderedSize.h,
                            pointerEvents: "none",
                        }}
                    >

                        {/* VISION BOXES */}
                        {filteredVisionBoxes.map((box, i) => {

                            const color = CLASS_COLORS[box.class] || "#00ffaa";

                            const left = box.x * renderedSize.w;
                            const top = box.y * renderedSize.h;
                            const width = box.width * renderedSize.w;
                            const height = box.height * renderedSize.h;

                            return (
                                <div
                                    key={`vision-${i}`}
                                    style={{
                                        position: "absolute",
                                        left,
                                        top,
                                        width,
                                        height,
                                        border: `2px solid ${box.status === "ng" ? "red" : color
                                            }`,
                                        borderRadius: 5,
                                    }}
                                />
                            );
                        })}


                        {/* POSITION NG BOXES */}
                        {/* POSITION NG BOXES */}
                        {filteredPositionBoxes.map((box, i) => {

                            const baseLeft = box.x * renderedSize.w;
                            const baseTop = box.y * renderedSize.h;
                            const baseWidth = box.width * renderedSize.w;
                            const baseHeight = box.height * renderedSize.h;

                            // const OFFSET = 4;

                            return (
                                <div
                                    key={`pos-${i}`}
                                    style={{
                                        position: "absolute",

                                        left: baseLeft,
                                        top: baseTop,

                                        width: baseWidth,
                                        height: baseHeight,

                                        border: "4px solid darkred",
                                        borderRadius: 7,

                                        boxShadow: "0 0 8px rgba(180,0,0,0.9)",

                                        background: "rgba(180,0,0,0.05)",

                                        pointerEvents: "none",
                                    }}
                                />
                            );
                        })}


                    </div>
                </div>


                {/* CONTROLS */}
                <div
                    style={{
                        ...glass,
                        position: "absolute",
                        bottom: -15,
                        padding: "12px 28px",
                        display: "flex",
                        gap: 25,
                    }}
                >

                    <SwapOutlined rotate={90} onClick={() => setFlipY(!flipY)} />
                    <SwapOutlined onClick={() => setFlipX(!flipX)} />

                    <RotateLeftOutlined onClick={() => setRotation((r) => r - 90)} />
                    <RotateRightOutlined onClick={() => setRotation((r) => r + 90)} />

                    <ZoomOutOutlined onClick={() => setScale((s) => Math.max(0.4, s - 0.2))} />
                    <ZoomInOutlined onClick={() => setScale((s) => Math.min(5, s + 0.2))} />

                </div>

            </div>


            {/* FILTER PANEL */}
            <div
                style={{
                    ...glass,
                    width: 340,
                    padding: 20,
                    margin: 10,
                    overflowY: "auto",
                }}
            >

                <h3 className="text-white text-lg font-semibold mb-4">
                    Filters & Legend
                </h3>

                {parts.map((p) => (

                    <div key={p.key} className="mb-5">

                        <div className="flex items-center gap-2 mb-1">

                            <div
                                style={{
                                    width: 16,
                                    height: 16,
                                    background: CLASS_COLORS[p.key],
                                    borderRadius: 4,
                                }}
                            />

                            <span className="text-white">{p.value}</span>

                        </div>

                        <div className="flex gap-2">

                            {["all", "ok", "ng"].map((v) => (

                                <button
                                    key={v}
                                    onClick={() =>
                                        setFilters((prev) => ({ ...prev, [p.key]: v }))
                                    }
                                    className={`px-3 py-1 text-xs rounded-md ${filters[p.key] === v
                                            ? "bg-white text-black"
                                            : "bg-white/20 text-white"
                                        }`}
                                >
                                    {v.toUpperCase()}
                                </button>

                            ))}

                        </div>

                    </div>

                ))}

            </div>

        </Modal>
    );
};

export default ZoomableImageWithBoundingBoxes;
