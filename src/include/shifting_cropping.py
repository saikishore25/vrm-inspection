def revert_boxes_from_big_box(big_box, small_boxes_rel, img_w =3840, img_h=2160):
    """
    big_box        : (cx, cy, w, h) normalized (on full image)
    small_boxes_rel: list of (cx, cy, w, h) normalized w.r.t cropped image

    returns        : list of (cx, cy, w, h) normalized w.r.t full image
    """
    bcx, bcy, bw, bh = big_box
    print(f"big box is in reverse {big_box}")
    print(f"small box in reverse {small_boxes_rel}")


    bx1 = (bcx - bw / 2) * img_w
    by1 = (bcy - bh / 2) * img_h
    bx2 = (bcx + bw / 2) * img_w
    by2 = (bcy + bh / 2) * img_h
    
    new_boxes = []

    for x1, y1, x2, y2 in small_boxes_rel:


        x1o = x1 + bx1
        y1o = y1 + by1
        x2o = x2 + bx1
        y2o = y2 + by1

        # normalize w.r.t full image
        cxn = ((x1o + x2o) / 2) / img_w
        cyn = ((y1o + y2o) / 2) / img_h
        wn  = x2o - x1o 
        hn  = y2o - y1o 

        new_boxes.append((x1o, y1o, wn, hn))
    print("boxesssssssssss")
    print(new_boxes)

    return new_boxes
    
def shift_boxes_to_big_box(big_box, small_boxes, img_w, img_h, string_output=False):
    """
    big_box     : (cx, cy, w, h)  -> normalized
    small_boxes : list of (cx, cy, w, h) -> normalized
    returns     : list of (cx, cy, w, h) normalized w.r.t image 
    """
    small_boxes = [tuple(box) for box in small_boxes]
    # print(small_boxes)
    print(f"big box is {big_box}")
    bcx, bcy, bw, bh = tuple(big_box)
    

    # big box in absolute xyxy
    bx1 = (bcx - bw / 2) * img_w
    by1 = (bcy - bh / 2) * img_h
    bx2 = (bcx + bw / 2) * img_w
    by2 = (bcy + bh / 2) * img_h

    crop_w = bx2 - bx1
    crop_h = by2 - by1

    new_boxes = []
    for  cx, cy, w, h in small_boxes:
        x1 = (cx - w / 2) * img_w
        y1 = (cy - h / 2) * img_h
        x2 = (cx + w / 2) * img_w
        y2 = (cy + h / 2) * img_h

        # keep only fully inside
        # if x1 < bx1 or y1 < by1 or x2 > bx2 or y2 > by2:
        #     print(f"Box {(cx, cy, w, h)} is not fully inside the big box, skipping.")
        #     continue
        # cx_pix = cx * img_w
        # cy_pix = cy * img_h

        # if not (bx1 <= cx_pix <= bx2 and by1 <= cy_pix <= by2):
        #     print(f"Box {(cx, cy, w, h)} center is outside the big box, skipping.")
        #     continue

        # shift
        x1n = x1 - bx1
        y1n = y1 - by1
        x2n = x2 - bx1
        y2n = y2 - by1

        # back to yolo (cropped image)
        cxn = ((x1n + x2n) / 2) / img_w
        cyn = ((y1n + y2n) / 2) / img_h
        wn  = (x2n - x1n) / img_w
        hn  = (y2n - y1n) / img_h

        new_boxes.append(( cxn, cyn, wn, hn))
    # print("RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR")
    # print(new_boxes)
    # print(small_boxes)
    # print(big_box)
    # # bcx, bcy, bw, bh
    # print(bh)
    # print("RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR")
    
        
    if string_output :
        if len(new_boxes) == 0:
            return ""
        x, y, w, h =new_boxes[0]
        return f"{x} {y} {w} {h}"
    
    return new_boxes


def crop_image_by_big_box(img, big_box):
    """
    big_box : (cx, cy, w, h) normalized
    """

    h, w = img.shape[:2]

    cx, cy, bw, bh = big_box

    x1 = int((cx - bw / 2) * w)
    y1 = int((cy - bh / 2) * h)
    x2 = int((cx + bw / 2) * w)
    y2 = int((cy + bh / 2) * h)

    x1 = max(0, x1)
    y1 = max(0, y1)
    x2 = min(w, x2)
    y2 = min(h, y2)

    return img[y1:y2, x1:x2]


if __name__ == "__main__":
    big_box = [0.49875337, 0.39789596, 0.17346002, 0.2777889]
    small_box = [(467.86773681640625, 50.39910888671875, 514.12060546875, 163.8445281982422)]
    print(revert_boxes_from_big_box(big_box=big_box, small_boxes_rel=small_box))

    
