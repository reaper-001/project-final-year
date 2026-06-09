import cv2
import os

# Using absolute path safety relative to where app.py sits
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
model_path = os.path.join(BASE_DIR, "models", "age_gender_model.bin")
config_path = os.path.join(BASE_DIR, "models", "age_gender_model.xml") # or .prototxt

# Double-check files exist before booting up the AI network
if not os.path.exists(model_path) or not os.path.exists(config_path):
    print("❌ Error: Model files are missing from the 'models/' folder!")
else:
    print("✅ Model files found. Loading network...")
    net = cv2.dnn.readNet(model_path, config_path)