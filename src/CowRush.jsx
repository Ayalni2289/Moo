import React, { useState, useEffect, useRef, useCallback } from "react";
import Confetti from "react-confetti";
import { useWindowSize } from "react-use";

// Animasyon ayarları
const TOTAL_FRAMES = 6; // 6 kare
const PLAYER_FRAME_WIDTH = 80; // kare genişliği
const SPRITE_SHEET_WIDTH = TOTAL_FRAMES * PLAYER_FRAME_WIDTH; // 480px
const COLLISION_OFFSET = 0.7; // Çarpışma hassasiyeti
const INITIAL_COW_COUNT = 10; // Başlangıçta 10 inek


// Oyun sabitleri
const GAME_DURATION = 60;
const PLAYER_WIDTH = 80;
const PLAYER_HEIGHT = 80;
const COW_SIZE = 120;

const COW_TYPES = {
  normal: { points: 2, speed: 2 },
  gold: { points: 3, speed: 1.5 },
  black: { points: 1, speed: 3 }
};

function CowRush() {
  const [playerPos, setPlayerPos] = useState({
    x: window.innerWidth / 2 - PLAYER_WIDTH / 2,
    y: window.innerHeight - 350
  });
  const [cows, setCows] = useState([]);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [carryingCowId, setCarryingCowId] = useState(null);
  const [gameActive, setGameActive] = useState(false);
  const [playerFrame, setPlayerFrame] = useState(0);
  const [playerMoving, setPlayerMoving] = useState(false);
  const [playerDirection, setPlayerDirection] = useState("right");
  const [assetsLoaded, setAssetsLoaded] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false); // Konfeti state

  const animationRef = useRef();
  const keys = useRef({});

  const { width, height } = useWindowSize(); // Konfeti için pencere boyutları

  // Kare değişim süresi (ms)
  const FRAME_INTERVAL = 100; // saniyede 10 kare
  const lastFrameTimeRef = useRef(0);

  // Resim yükleme
  useEffect(() => {
    const loadAssets = async () => {
      const images = [
        "/images/player.png",
        "/images/sprite.png",
        "/images/barn.png",
        "/images/background.png",
        "/images/normal-cow.png",
        "/images/gold-cow.png",
        "/images/black-cow.png"
      ];

      try {
        await Promise.all(
          images.map(
            src =>
              new Promise((resolve, reject) => {
                const img = new Image();
                img.src = src;
                img.onload = resolve;
                img.onerror = () => reject(`Resim yüklenemedi: ${src}`);
              })
          )
        );
        setAssetsLoaded(true);
      } catch (error) {
        console.error("Resim yükleme hatası:", error);
        setAssetsLoaded(true);
      }
    };

    loadAssets();
    return () => cancelAnimationFrame(animationRef.current);
  }, []);

  // Animasyon loop (sabit hız)
  const animate = useCallback(
    (time) => {
      if (playerMoving) {
        if (time - lastFrameTimeRef.current > FRAME_INTERVAL) {
          setPlayerFrame(prev => (prev + 1) % TOTAL_FRAMES);
          lastFrameTimeRef.current = time;
        }
      }
      animationRef.current = requestAnimationFrame(animate);
    },
    [playerMoving]
  );

  useEffect(() => {
    if (gameActive) {
      animationRef.current = requestAnimationFrame(animate);
    }
    return () => cancelAnimationFrame(animationRef.current);
  }, [gameActive, animate]);

  // İnek oluşturma
  const generateRandomCow = useCallback((id) => {
    const types = Object.keys(COW_TYPES);
    const type = types[Math.floor(Math.random() * types.length)];
    return {
      id,
      x: Math.random() * (window.innerWidth - COW_SIZE),
      y: -COW_SIZE,
      type,
      captured: false,
      speed: COW_TYPES[type].speed
    };
  }, []);

  // Oyunu başlat
  const startGame = useCallback(() => {
    if (!assetsLoaded) {
      console.log("Resimler henüz yüklenmedi!");
      return;
    }
    setScore(0);
    setTimeLeft(GAME_DURATION);
    setCows(Array.from({ length: INITIAL_COW_COUNT }, (_, i) => generateRandomCow(i + 1)));
    setPlayerPos({
      x: window.innerWidth / 2 - PLAYER_WIDTH / 2,
      y: window.innerHeight - 350
    });
    setCarryingCowId(null);
    setGameActive(true);
    setPlayerFrame(0);
    setPlayerMoving(false);
    setShowConfetti(false); // Yeni oyun başladığında konfeti gizle
  }, [assetsLoaded, generateRandomCow]);

  // Klavye eventleri
  useEffect(() => {
    if (!gameActive) return;

    const handleKeyDown = (e) => {
      keys.current[e.key] = true;
      if (e.key === "ArrowLeft") setPlayerDirection("left");
      else if (e.key === "ArrowRight") setPlayerDirection("right");
      setPlayerMoving(true);
    };

    const handleKeyUp = (e) => {
      keys.current[e.key] = false;

      if (
        !keys.current["ArrowLeft"] &&
        !keys.current["ArrowRight"] &&
        !keys.current["ArrowUp"] &&
        !keys.current["ArrowDown"]
      ) {
        setPlayerMoving(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [gameActive]);

  // Hareket işlemi
  useEffect(() => {
    if (!gameActive) return;

    const SPEED = 15;

    const moveInterval = setInterval(() => {
      setPlayerPos(prev => {
        let newX = prev.x;
        let newY = prev.y;

        if (keys.current["ArrowLeft"] || keys.current["a"]) {
          newX -= SPEED;
        }
        if (keys.current["ArrowRight"] || keys.current["d"]) {
          newX += SPEED;
        }
        if (keys.current["ArrowUp"] || keys.current["w"]) {
          newY -= SPEED;
        }
        if (keys.current["ArrowDown"] || keys.current["s"]) {
          newY += SPEED;
        }

        newX = Math.max(0, Math.min(window.innerWidth - PLAYER_WIDTH, newX));
        newY = Math.max(0, Math.min(window.innerHeight - PLAYER_HEIGHT, newY));

        return { x: newX, y: newY };
      });
    }, 50);

    return () => clearInterval(moveInterval);
  }, [gameActive]);
  
useEffect(() => {
  if (!gameActive) return;

  const interval = setInterval(() => {
    setCows(prev => {
      const maxId = prev.reduce((max, cow) => (cow.id > max ? cow.id : max), 0);
      const newCows = Array.from({ length: 4 }, (_, i) => generateRandomCow(maxId + i + 1));
      return [...prev, ...newCows];
    });
  }, 5000); // 5000 ms = 5 saniye

  return () => clearInterval(interval);
}, [gameActive, generateRandomCow]);
  // İnek hareketi
  useEffect(() => {
    if (!gameActive) return;

    const interval = setInterval(() => {
      setCows(prev =>
        prev.map(cow => {
          if (cow.captured) return cow;
          const newY = cow.y + cow.speed;
          return newY > window.innerHeight
            ? generateRandomCow(cow.id)
            : { ...cow, y: newY };
        })
      );
    }, 50);

    return () => clearInterval(interval);
  }, [gameActive, generateRandomCow]);

  // Çarpışma kontrolü
  useEffect(() => {
    if (!gameActive || carryingCowId !== null) return;

    const checkCollision = () => {
      setCows(prevCows =>
        prevCows.map(cow => {
          if (cow.captured) return cow;

          const playerRect = {
            x: playerPos.x + PLAYER_WIDTH * (1 - COLLISION_OFFSET) / 2,
            y: playerPos.y + PLAYER_HEIGHT * (1 - COLLISION_OFFSET) / 2,
            width: PLAYER_WIDTH * COLLISION_OFFSET,
            height: PLAYER_HEIGHT * COLLISION_OFFSET
          };

          const cowRect = {
            x: cow.x + COW_SIZE * (1 - COLLISION_OFFSET) / 2,
            y: cow.y + COW_SIZE * (1 - COLLISION_OFFSET) / 2,
            width: COW_SIZE * COLLISION_OFFSET,
            height: COW_SIZE * COLLISION_OFFSET
          };

          const isColliding =
            playerRect.x < cowRect.x + cowRect.width &&
            playerRect.x + playerRect.width > cowRect.x &&
            playerRect.y < cowRect.y + cowRect.height &&
            playerRect.y + playerRect.height > cowRect.y;

          if (isColliding) {
            setCarryingCowId(cow.id);
            return { ...cow, captured: true };
          }
          return cow;
        })
      );
    };

    const interval = setInterval(checkCollision, 50);
    return () => clearInterval(interval);
  }, [playerPos, gameActive, carryingCowId]);

  // İnek taşıma
  useEffect(() => {
    if (!gameActive || carryingCowId === null) return;

    setCows(prev =>
      prev.map(cow => {
        if (cow.id === carryingCowId) {
          return {
            ...cow,
            x: playerPos.x + (PLAYER_WIDTH - COW_SIZE) / 2,
            y: playerPos.y - COW_SIZE * 0.6
          };
        }
        return cow;
      })
    );
  }, [playerPos, carryingCowId, gameActive]);

  // Ahıra bırakma
  useEffect(() => {
    if (!gameActive || carryingCowId === null) return;

    const barnArea = {
      x: window.innerWidth - 320,
      y: window.innerHeight - 200,
      width: 200,
      height: 200
    };

    const isInBarn =
      playerPos.x + PLAYER_WIDTH > barnArea.x &&
      playerPos.x < barnArea.x + barnArea.width &&
      playerPos.y + PLAYER_HEIGHT > barnArea.y &&
      playerPos.y < barnArea.y + barnArea.height;

    if (isInBarn) {
      const cow = cows.find(c => c.id === carryingCowId);
      if (cow) {
        setScore(prev => prev + COW_TYPES[cow.type].points);
        setCows(prev => prev.filter(c => c.id !== carryingCowId));
        setCarryingCowId(null);

        // Konfeti patlat
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 3000);
      }
    }
  }, [playerPos, carryingCowId, cows, gameActive]);

  // Geri sayım
  useEffect(() => {
    if (!gameActive || timeLeft <= 0) {
      if (timeLeft <= 0) setGameActive(false);
      return;
    }
    const timer = setTimeout(() => setTimeLeft(prev => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [timeLeft, gameActive]);

  // Render oyuncu
  const renderPlayer = () => {
    if (!assetsLoaded) return null;

    return playerMoving ? (
      <div style={{
        position: "absolute",
        left: `${playerPos.x}px`,
        top: `${playerPos.y}px`,
        width: `${PLAYER_FRAME_WIDTH}px`,
        height: `${PLAYER_HEIGHT}px`,
        overflow: "hidden",
        zIndex: 5,
        transform: playerDirection === "left" ? "scaleX(-1)" : "none"
      }}>
        <img
          src="/images/sprite.png"
          style={{
            position: "relative",
            left: `-${playerFrame * PLAYER_FRAME_WIDTH}px`,
            width: `${SPRITE_SHEET_WIDTH}px`,
            height: `${PLAYER_HEIGHT}px`,
            imageRendering: "pixelated"
          }}
          alt="Player walking"
          draggable={false}
        />
      </div>
    ) : (
      <img
        src="/images/player.png"
        style={{
          position: "absolute",
          left: `${playerPos.x}px`,
          top: `${playerPos.y}px`,
          width: `${PLAYER_WIDTH}px`,
          height: `${PLAYER_HEIGHT}px`,
          zIndex: 5,
          transform: playerDirection === "left" ? "scaleX(-1)" : "none",
          imageRendering: "pixelated"
        }}
        alt="Player idle"
        draggable={false}
      />
    );
  };

  return (
    <div style={{
      position: "relative",
      width: "100vw",
      height: "100vh",
      background: "url('/images/background.png') center/cover no-repeat",
      overflow: "hidden",
      userSelect: "none"
    }}>
      {!assetsLoaded && (
        <div style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          color: "white",
          fontSize: "24px",
          zIndex: 100
        }}>
          Loading...
        </div>
      )}

      <img src="/images/barn.png" alt="Barn" style={{
        position: "absolute",
        bottom: "200px",
        right: "120px",
        width: "200px",
        height: "200px",
        pointerEvents: "none",
        zIndex: 3
      }} />

      {cows.map(cow => (
        <img
          key={cow.id}
          src={`/images/${cow.type}-cow.png`}
          alt={`${cow.type} cow`}
          style={{
            position: "absolute",
            left: cow.x,
            top: cow.y,
            width: COW_SIZE,
            height: "auto",
            transition: "left 0.1s linear, top 0.1s linear",
            zIndex: cow.id === carryingCowId ? 10 : 2
          }}
          draggable={false}
        />
      ))}

      {renderPlayer()}

      {/* Konfeti */}
      {showConfetti && <Confetti width={width} height={height} recycle={false} />}

      <div style={{
        position: "absolute",
        top: 10,
        left: 10,
        color: "white",
        fontSize: 24,
        fontWeight: "bold",
        textShadow: "2px 2px 4px black",
        zIndex: 20
      }}>
        Score: {score} <br />
        Time: {timeLeft}s
      </div>

      {!gameActive && assetsLoaded && (
        <div style={{
          position: "absolute",
          top: "40%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          background: "rgba(0,0,0,0.8)",
          color: "white",
          padding: "20px 40px",
          borderRadius: 12,
          fontSize: 28,
          textAlign: "center",
          zIndex: 50
        }}>
          <div>Game Over!</div>
          <div>Total Score: {score}</div>
          <button
            onClick={startGame}
            style={{
              marginTop: 20,
              padding: "10px 20px",
              fontSize: 18,
              background: "#4CAF50",
              color: "white",
              border: "none",
              borderRadius: 6,
              cursor: "pointer"
            }}
          >
            {score > 0 ? "Play Again" : "Start Game"}
          </button>
        </div>
      )}
    </div>
  );
}

export default CowRush;
