document.addEventListener("DOMContentLoaded", () => {
  const output = document.getElementById("terminal-output");
  const input  = document.getElementById("terminal-input");

  const API_BASE = "http://localhost:8000";

  let sessionId  = null;
  let gameActive = false;

  // ── ASCII hangman stages (0 wrong = empty, 6 wrong = full) ──
  const HANGMAN = [
    ["  +---+", "  |   |", "      |", "      |", "      |", "      |", "========="],
    ["  +---+", "  |   |", "  O   |", "      |", "      |", "      |", "========="],
    ["  +---+", "  |   |", "  O   |", "  |   |", "      |", "      |", "========="],
    ["  +---+", "  |   |", "  O   |", " /|   |", "      |", "      |", "========="],
    ["  +---+", "  |   |", "  O   |", " /|\\  |", "      |", "      |", "========="],
    ["  +---+", "  |   |", "  O   |", " /|\\  |", " /    |", "      |", "========="],
    ["  +---+", "  |   |", "  O   |", " /|\\  |", " / \\  |", "      |", "========="],
  ];

  function printLine(text) {
    const line = document.createElement("div");
    line.textContent = text;
    output.appendChild(line);
    output.scrollTop = output.scrollHeight;
  }

  function printBlank() {
    printLine("");
  }

  function clearTerminal() {
    output.innerHTML = "";
  }

  function drawHangman(attemptsLeft) {
    const stage = HANGMAN[6 - attemptsLeft];
    stage.forEach(row => printLine(row));
  }

  // ── Start a new game via the API ──
  async function startGame() {
    printLine("Connecting to game server...");
    try {
      const res = await fetch(`${API_BASE}/start`, { method: "POST" });
      if (!res.ok) throw new Error("Server error");
      const data = await res.json();

      sessionId  = data.session_id;
      gameActive = true;

      printBlank();
      drawHangman(data.attempts);
      printBlank();
      printLine(`Word:  ${data.word_state}`);
      printLine(`Lives: ${data.attempts}`);
      printBlank();
      printLine("Guess a letter:");
    } catch (err) {
      printLine("Could not reach the server.");
      printLine("Make sure your FastAPI backend is running:");
      printLine("  uvicorn main:app --reload");
    }
  }

  // ── Send a guess to the API ──
  async function sendGuess(letter) {
    try {
      const res = await fetch(`${API_BASE}/guess`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId, letter }),
      });
      if (!res.ok) throw new Error("Server error");
      const data = await res.json();

      printBlank();
      drawHangman(data.attempts);
      printBlank();
      printLine(`Word:  ${data.word_state}`);
      printLine(`Lives: ${data.attempts}`);
      printLine(`       ${data.message}`);

      if (data.game_over) {
        gameActive = false;
        sessionId  = null;
        printBlank();
        if (data.won) {
          printLine("🎉 You won! Type 'start' to play again.");
        } else {
          printLine(`💀 Game over! The word was: ${data.word}`);
          printLine("Type 'start' to try again.");
        }
      }
    } catch (err) {
      printLine("Lost connection to server.");
    }
  }

  // ── Command router ──
  function handleCommand(cmd) {
    switch (cmd.toLowerCase()) {
      case "start":
        startGame();
        break;
      case "clear":
        clearTerminal();
        break;
      case "help":
        printLine("Commands:");
        printLine("  start  – begin a new Hangman game");
        printLine("  clear  – clear the terminal");
        printLine("  help   – show this message");
        printLine("While playing, type any letter to guess.");
        break;
      default:
        printLine(`Unknown command: '${cmd}'. Type 'help'.`);
    }
  }

  // ── Boot message ──
  printLine("Portfolio Terminal v1.0");
  printLine("Type 'start' to play Hangman, or 'help' for commands.");

  // ── Key handler ──
  input.addEventListener("keydown", async (e) => {
    if (e.key !== "Enter") return;

    const value = input.value.trim();
    input.value = "";
    if (!value) return;

    printLine(`> ${value}`);

    // If a game is active and the user typed a single letter, treat it as a guess
    if (gameActive && value.length === 1 && /^[a-zA-Z]$/.test(value)) {
      await sendGuess(value);
    } else {
      handleCommand(value);
    }
  });
});
