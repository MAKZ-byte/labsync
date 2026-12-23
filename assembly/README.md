# LabSync – 8086 Assembly Module (Reservation Conflict Checker)

A standalone **8086 Assembly** program (MASM / EMU8086 syntax, `.MODEL SMALL`, DOS `.EXE`)
that implements the same **reservation time-conflict logic** used by the LabSync web app in
`src/services/labSyncService.ts`.

> **Honest scope statement**
> * The Assembly program **runs in DOS / EMU8086 / DOSBox, not in the browser**.
> * It is **not connected** to the React application. There is no fake integration:
>   the React app keeps using its own TypeScript validation, unchanged.
> * The connection is **logical**: both implement the *same rule*, and they were checked
>   against each other on identical inputs (see "What was tested").

| File | Purpose |
|---|---|
| `reservation_check.asm` | The 8086 source code (heavily commented) |
| `RESCHECK.EXE` | Pre-built DOS executable (built with JWasm, strict 8086 mode) – run it in DOSBox |
| `test_cases.txt` | Test cases and the expected result of each |
| `verify_ts_parity.ts` | Runs the same cases through the real TypeScript function (optional) |

---

## 1. How it corresponds to the TypeScript code

```ts
// src/services/labSyncService.ts
function toMinutes(t) { const [hh, mm] = t.split(':').map(Number); return hh * 60 + mm; }

function timesOverlap(startA, endA, startB, endB) {
  return toMinutes(startA) < toMinutes(endB) && toMinutes(startB) < toMinutes(endA);
}
```

| TypeScript (`labSyncService.ts`) | Assembly (`reservation_check.asm`) |
|---|---|
| `toMinutes()` → `hh * 60 + mm` | `READ_TIME` – `MUL BL` (HH × 60) then `ADD AX, CX` (+ MM) |
| `timesOverlap()` | `TIMES_OVERLAP` – two `CMP` + `JAE` |
| `toMinutes(start) >= toMinutes(end)` → "End time must be later than start time." | `RANGE_VALID` – `CMP AX,BX` + `JAE` |
| `reservations.find(r => r.status !== 'Cancelled' && r.labId === … && r.date === … && timesOverlap(…))` | `OPT_CHECK_TABLE` – a `LOOP` over `resTable`, `CMP` on status / lab / day, then `CALL TIMES_OVERLAP` |
| `INITIAL_RESERVATIONS` (mock data) | `resTable` (same 4 reservations, times stored in minutes) |
| "Duplicate booking blocked: …" | `RESULT: BLOCKED - Duplicate booking (conflicts with RES-…)` |

**Core rule:** two time ranges conflict only when `startA < endB` **and** `startB < endA`.
The comparison is strict, so a booking that starts exactly when another ends is **allowed**
(e.g. 11:45 after 11:45). In Assembly this is `JAE` (jump if above-or-equal) – it also jumps
on *equal*, so touching ranges are treated as "no overlap".

**Not modelled in Assembly** (still done only by the TypeScript app): the recurring weekly
timetable check, laboratory capacity, and maintenance status. The table also stores the day as a
day-of-month number for December 2026, as in the mock data.

### Worked example (test case 3 – back-to-back)
A = 10:15–11:45 → 615..705 min, B = 11:45–13:15 → 705..795 min

```
MOV AX, startA     ; 615
CMP AX, endB       ; 615 vs 795  -> 615 < 795, JAE not taken
MOV AX, startB     ; 705
CMP AX, endA       ; 705 vs 705  -> equal, so JAE IS taken
JAE NO_OVL         ; -> AL = 0  -> NO CONFLICT
```

---

## 2. Instructions used and why

| Instruction | Where / why |
|---|---|
| `MOV` | Load/store minutes, copy table fields, set up `DS` (`MOV AX,@DATA` / `MOV DS,AX`) |
| `LEA` | Put the address of a message/buffer/table into `DX` or `SI` |
| `ADD` / `SUB` | `ADD` builds HH×60+MM and steps through the table (`ADD SI,RECSIZE`); `SUB` converts ASCII digits to numbers and computes duration = end − start |
| `INC` | Counters (test number, passed tests, digit count) |
| `CMP` | Time comparison (`startA` vs `endB`, `startB` vs `endA`), status/lab/day checks, input validation |
| `JAE`, `JA`, `JB` | Unsigned comparisons (JAE gives the strict-`<` behaviour) |
| `JE`, `JNE` | Equality tests: lab/day match, status = Cancelled, menu choice, expected = actual |
| `JC` / `STC` / `CLC` | `PARSE2` reports "not digits" using the Carry flag |
| `JMP`, `LOOP` | Menu loop; table/test loops (`LOOP` decrements `CX` and jumps while `CX ≠ 0`) |
| `MUL` | HH × 60 and tens × 10 (`MUL BL` → result in `AX`) |
| `DIV` | Minutes ÷ 60 → hours/minutes; ÷ 10 to print decimal digits |
| `SHL` | `SHL BX,1` = ×2, indexes the table of status-name pointers |
| `PUSH` / `POP` | Save registers in procedures; reverse the order of digits when printing numbers |
| `CALL` / `RET` | Procedures (`TIMES_OVERLAP`, `RANGE_VALID`, `READ_TIME`, `PRINT_NUM`, …) |
| `INT 21h` | DOS services: `01h` read key, `02h` print char, `09h` print string, `0Ah` read line, `4Ch` terminate |

Registers: `AX/AL/AH` (arithmetic, results), `BX/BL/BH`, `CX` (loop counter), `DX` (string
address / digit), `SI` (pointer into tables and buffers), `DS` (data segment), `SP` (stack,
via PUSH/POP/CALL), and flags `ZF`, `CF`.

Only genuine **8086** instructions are used (no `PUSHA`, no `SHL reg,imm8`, no 32-bit registers);
the file assembles with JWasm's `-0` (8086-only) switch.

---

## 3. How to run it

### Option A – EMU8086 (typical for COAL labs)
1. Open EMU8086 → **File → Open** → `reservation_check.asm`.
2. Click **Emulate**, then **Run**. The console window shows the menu.
3. Press `1`–`4` (no Enter needed for the menu).

### Option B – DOSBox with the pre-built `RESCHECK.EXE`
A 16-bit DOS program does not run directly on 64-bit Windows/macOS, so use DOSBox:
```
mount c C:\path\to\LabSync\assembly
c:
RESCHECK.EXE
```
(use your real folder path; on Linux/macOS e.g. `mount c ~/LabSync/assembly`)

### Option C – rebuild it yourself
* **JWasm** (used for testing here): `jwasm -0 -mz -Fo=RESCHECK.EXE reservation_check.asm`
* **MASM 6.x / TASM** (inside DOSBox): `ml /c reservation_check.asm` then `link reservation_check.obj;`
  (TASM: `tasm reservation_check.asm` then `tlink reservation_check.obj`)

---

## 4. Suggested presentation demo (about 2 minutes)

1. Show `labSyncService.ts` → the `timesOverlap` function (two comparisons joined by `&&`).
2. Show `reservation_check.asm` → procedure `TIMES_OVERLAP` (two `CMP` + two `JAE`).
3. Run the program, press **3**: 11 of 11 tests **[PASS]**.
4. Press **1**, enter `10:15 11:45 11:45 13:15` → **NO CONFLICT** + "back-to-back allowed".
5. Press **1** again with `10:15 11:45 11:00 12:30` → **CONFLICT**.
6. Press **2**, lab `2`, day `02`, `11:00`–`12:00` → **BLOCKED (RES-401)** – the same booking the web
   app blocks as "Duplicate booking blocked".
7. (Optional) In the web app, *Class Reservations* → book B-204 on 2026-12-02 at 11:00–12:00 and
   show the identical rejection.

Optional side-by-side check of the TypeScript logic: `npx tsx assembly/verify_ts_parity.ts`

---

## 5. What was tested

| Check | Result |
|---|---|
| Assembles with JWasm 2.22, `-0` (8086-only) | 0 errors, 0 warnings; all 41 conditional jumps/loops are short (EMU8086-safe) |
| Menu option 3 – 11 built-in test cases | 11 of 11 passed (run in DOSBox 0.74) |
| Menu option 2 – 10 table scenarios | all as expected |
| Menu option 1 vs real TypeScript `validateReservationRequest()` | 129 random/boundary cases, 0 differences |
| Invalid input handling | verified |
| **EMU8086** | **Not tested** (Windows-only tool, not available when this was prepared). The syntax is standard MASM-style (`.MODEL SMALL`, `.DATA`, `.CODE`, `PROC/ENDP`, `INT 21h`) and should assemble, but run it once before the presentation. If EMU8086 reports an error, it names the exact line in its error list; Option B (DOSBox + `RESCHECK.EXE`) is a ready fallback. |
