import os
import cv2
import numpy as np


def ensure_sample_images(samples_dir: str) -> str:
    """Generate a calibrated ArUco mat + broken cabinet knob sample image for testing."""
    os.makedirs(samples_dir, exist_ok=True)
    sample_path = os.path.join(samples_dir, "sample_cabinet_knob_aruco.png")
    if os.path.exists(sample_path):
        return sample_path

    # Create 800x800 light-grey calibration mat
    canvas = np.full((800, 800, 3), 242, dtype=np.uint8)
    aruco_dict = cv2.aruco.getPredefinedDictionary(cv2.aruco.DICT_4X4_50)

    marker_size = 96
    positions = [(40, 40), (664, 40), (664, 664), (40, 664)]
    for marker_id, (x, y) in enumerate(positions):
        m_img = cv2.aruco.generateImageMarker(aruco_dict, marker_id, marker_size)
        m_bgr = cv2.cvtColor(m_img, cv2.COLOR_GRAY2BGR)
        canvas[y : y + marker_size, x : x + marker_size] = m_bgr

    # Draw subtle calibration grid
    for gx in range(150, 660, 50):
        cv2.line(canvas, (gx, 150), (gx, 650), (220, 224, 230), 1)
        cv2.line(canvas, (150, gx), (650, gx), (220, 224, 230), 1)

    # Draw a realistic dark cabinet knob in the center (approx 35mm diameter at ~5 px/mm => radius ~88px)
    center = (400, 400)
    cv2.circle(canvas, center, 88, (48, 52, 60), -1)
    cv2.circle(canvas, center, 88, (25, 28, 34), 3)
    # Inner bevel & screw-hole shadow
    cv2.circle(canvas, center, 56, (64, 69, 78), 2)
    cv2.circle(canvas, center, 11, (20, 22, 26), -1)

    cv2.imwrite(sample_path, canvas)
    return sample_path
