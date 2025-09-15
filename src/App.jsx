import React, { useRef, useEffect, useState } from 'react';
import './App.css'; // <-- Importa el CSS

function App() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [result, setResult] = useState('');
  
  // Esta es la función que envía los datos al backend
  const sendDataToBackend = async (landmarks) => {
    try {
        const flatLandmarks = landmarks.map(p => [p.x, p.y, p.z]).flat();

        const response = await fetch('https://backend-g3do.onrender.com/reconocer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ landmarks: flatLandmarks }),
});
        const data = await response.json();
        setResult(data.letra);

    } catch (error) {
        console.error('Puta, hubo un error:', error);
    }
  };

  useEffect(() => {
    const scripts = [
      "https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils@0.3/camera_utils.js",
      "https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4/hands.js",
      "https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils@0.3/drawing_utils.js",
      "https://cdn.jsdelivr.net/npm/@mediapipe/control_utils@0.6/control_utils.js"
    ];

    const loadScripts = async () => {
      await Promise.all(
        scripts.map(scriptSrc => {
          return new Promise((resolve) => {
            const script = document.createElement('script');
            script.src = scriptSrc;
            script.onload = resolve;
            document.body.appendChild(script);
          });
        })
      );
      initializeHands();
    };

    const initializeHands = async () => {
      const hands = new window.Hands({
        locateFile: (file) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4/${file}`;
        },
      });

      hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      hands.onResults((results) => {
        const canvasElement = canvasRef.current;
        const canvasCtx = canvasElement.getContext('2d');
        canvasCtx.save();
        canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
        canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);
        
        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
          for (const landmarks of results.multiHandLandmarks) {
            window.drawConnectors(canvasCtx, landmarks, window.HAND_CONNECTIONS,
                                   {color: '#00FF00', lineWidth: 5});
            window.drawLandmarks(canvasCtx, landmarks, {color: '#FF0000', lineWidth: 2});
          }
          const landmarks = results.multiHandLandmarks[0];
          sendDataToBackend(landmarks); 
        } else {
          setResult('Esperando...');
        }
        canvasCtx.restore();
      });

      if (videoRef.current) {
        const camera = new window.Camera(videoRef.current, {
          onFrame: async () => {
            await hands.send({ image: videoRef.current });
          },
          width: 640,
          height: 480,
        });
        camera.start();
      }
    };

    loadScripts();
  }, []);

  return (
  <div className="App">
    <h1>Reconocimiento de Señas</h1>
    <div className="video-container">
      <video 
        ref={videoRef} 
        autoPlay={true}
        style={{ display: 'none' }}
      />
      <canvas 
        ref={canvasRef} 
        width={640}
        height={480}
      />
    </div>
    <div id="resultado">
      {result || '...'}
    </div>
  </div>
);
}

export default App;