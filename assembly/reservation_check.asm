; ======================================================================
;  LabSync - Reservation Time-Conflict Checker            (8086 Assembly)
;  COAL Project  |  MASM / EMU8086 compatible  |  .MODEL SMALL (DOS .EXE)
; ----------------------------------------------------------------------
;  This program re-implements, in 8086 Assembly, the reservation
;  conflict logic found in  src/services/labSyncService.ts :
;
;      function toMinutes(t)          -> READ_TIME  (HH*60 + MM)
;      function timesOverlap(...)     -> TIMES_OVERLAP
;          return toMinutes(startA) < toMinutes(endB)
;              && toMinutes(startB) < toMinutes(endA);
;      if (start >= end) -> error     -> RANGE_VALID
;      reservations.find(r => r.status !== 'Cancelled'
;            && r.labId === lab && r.date === date
;            && timesOverlap(...))    -> OPT_CHECK_TABLE (the loop)
;
;  RULE (same as the TypeScript code):  two ranges conflict only if
;        startA < endB   AND   startB < endA
;  The comparisons are STRICT, so a booking that starts exactly when the
;  previous one ends (e.g. 11:45 after 11:45) is NOT a conflict.
;
;  All times are converted to MINUTES SINCE MIDNIGHT (0..1439) so a
;  single 16-bit CMP compares two times.
;
;  Only 8086 instructions are used (no 186/286/386 instructions).
;  NOTE: this program runs in DOS/EMU8086. It is NOT executed by the
;  browser and is NOT linked to the React app; it is a standalone
;  Assembly version of the same logic.
; ======================================================================

.MODEL SMALL
.STACK 100h

CR          EQU 13              ; carriage return
LF          EQU 10              ; line feed
RECSIZE     EQU 12              ; bytes per reservation record (6 words)
RES_COUNT   EQU 5               ; records in resTable
OVL_COUNT   EQU 8               ; overlap test cases
RNG_COUNT   EQU 3               ; range-validity test cases

; ======================================================================
.DATA
; ----------------------------------------------------------------------
; Working variables (all times are MINUTES since 00:00)
; ----------------------------------------------------------------------
startA      DW 0                ; range A start  (requested / first)
endA        DW 0                ; range A end
startB      DW 0                ; range B start  (existing / second)
endB        DW 0                ; range B end
reqLab      DW 0                ; requested lab number   (1..5)
reqDay      DW 0                ; requested day of month (Dec 2026)
hh          DB 0                ; parsed hours
mm          DB 0                ; parsed minutes
passCnt     DW 0                ; number of passed test cases
testNo      DW 0                ; running test-case number

; DOS buffered-input buffer (INT 21h, AH=0Ah): max, actual, data
inbuf       DB 6, 0, 6 DUP(0)

; ----------------------------------------------------------------------
; Existing reservations  (mirrors INITIAL_RESERVATIONS in mockData.ts)
; record = lab, day, start, end, status, id        (6 words = 12 bytes)
;   lab    : 1=A-101 2=B-204 3=C-108 4=D-302 5=E-105
;   day    : day of December 2026
;   status : 0=Confirmed 1=Pending 2=Cancelled
; ----------------------------------------------------------------------
resTable    DW 2, 2, 615, 705, 0, 401   ; RES-401 B-204 02-Dec 10:15-11:45 Confirmed
            DW 1, 2, 840, 930, 0, 402   ; RES-402 A-101 02-Dec 14:00-15:30 Confirmed
            DW 4, 3, 720, 810, 1, 403   ; RES-403 D-302 03-Dec 12:00-13:30 Pending
            DW 3, 4, 510, 600, 0, 404   ; RES-404 C-108 04-Dec 08:30-10:00 Confirmed
            ; Extra DEMO record (not in mockData.ts): a CANCELLED booking.
            ; It shows that cancelled reservations are ignored, exactly as
            ; "res.status !== 'Cancelled'" does in the TypeScript code.
            DW 2, 2, 780, 870, 2, 999   ; (demo)  B-204 02-Dec 13:00-14:30 Cancelled

statusPtr   DW OFFSET sConf, OFFSET sPend, OFFSET sCanc

; ----------------------------------------------------------------------
; Built-in test cases 1: timesOverlap  (A start,A end,B start,B end,
;                                       expected 1=conflict 0=no, text)
; ----------------------------------------------------------------------
ovlTests    DW 615, 705, 660, 750, 1, OFFSET d1
            DW 615, 705, 780, 870, 0, OFFSET d2
            DW 615, 705, 705, 795, 0, OFFSET d3
            DW 615, 705, 525, 615, 0, OFFSET d4
            DW 615, 705, 630, 660, 1, OFFSET d5
            DW 615, 705, 615, 705, 1, OFFSET d6
            DW 615, 705, 704, 780, 1, OFFSET d7
            DW 615, 705, 420,1080, 1, OFFSET d8

d1          DB 'A 10:15-11:45 vs B 11:00-12:30  partial overlap        $'
d2          DB 'A 10:15-11:45 vs B 13:00-14:30  no overlap             $'
d3          DB 'A 10:15-11:45 vs B 11:45-13:15  B starts when A ends   $'
d4          DB 'A 10:15-11:45 vs B 08:45-10:15  B ends when A starts   $'
d5          DB 'A 10:15-11:45 vs B 10:30-11:00  B inside A             $'
d6          DB 'A 10:15-11:45 vs B 10:15-11:45  identical ranges       $'
d7          DB 'A 10:15-11:45 vs B 11:44-13:00  overlap by 1 minute    $'
d8          DB 'A 10:15-11:45 vs B 07:00-18:00  B contains A           $'

; ----------------------------------------------------------------------
; Built-in test cases 2: range validity  (start, end, expected 1=valid)
; ----------------------------------------------------------------------
rngTests    DW 720, 660, 0, OFFSET r1
            DW 600, 600, 0, OFFSET r2
            DW 600, 660, 1, OFFSET r3

r1          DB 'Range 12:00-11:00  end before start        $'
r2          DB 'Range 10:00-10:00  zero length             $'
r3          DB 'Range 10:00-11:00  normal range            $'

; ----------------------------------------------------------------------
; Messages ($ terminated for INT 21h / AH=09h)
; ----------------------------------------------------------------------
msgMenu     DB CR,LF,'=========================================================',CR,LF
            DB ' LabSync - Reservation Conflict Checker (8086 Assembly)',CR,LF
            DB '=========================================================',CR,LF
            DB ' 1. Compare two time ranges   (timesOverlap)',CR,LF
            DB ' 2. Check a new request against existing reservations',CR,LF
            DB ' 3. Run built-in test cases',CR,LF
            DB ' 4. Exit',CR,LF
            DB ' Choose (1-4): $'
msgBadChoice DB ' Invalid choice. Please press 1, 2, 3 or 4.',CR,LF,'$'
msgBye      DB ' Program finished. Goodbye.',CR,LF,'$'

msgRangeA   DB CR,LF,'--- Range A (e.g. an existing reservation) ---',CR,LF,'$'
msgRangeB   DB CR,LF,'--- Range B (e.g. the requested reservation) ---',CR,LF,'$'
pStart      DB ' Start time (HH:MM, 24-hour): $'
pEnd        DB ' End   time (HH:MM, 24-hour): $'
msgBadTime  DB ' Invalid time. Use HH:MM, e.g. 09:30 (00:00 - 23:59).',CR,LF,'$'
msgBadRange DB ' ERROR: End time must be later than start time.',CR,LF,'$'

msgLabA     DB '  A: $'
msgLabB     DB '  B: $'
msgDash     DB ' - $'
msgParen    DB '  (duration $'
msgMin      DB ' min)',CR,LF,'$'

msgConflict DB CR,LF,' RESULT: CONFLICT - the two time ranges overlap.',CR,LF
            DB '         (startA < endB  AND  startB < endA)',CR,LF,'$'
msgNoConf   DB CR,LF,' RESULT: NO CONFLICT - the time ranges do not overlap.',CR,LF,'$'
msgTouch    DB ' NOTE: one range starts exactly when the other ends.',CR,LF
            DB '       Back-to-back bookings are allowed (strict < compare).',CR,LF,'$'

msgTblHdr   DB CR,LF,' Existing reservations (copy of mockData.ts):',CR,LF,'$'
msgResPfx   DB '  RES-$'
msgLabPfx   DB '  lab $'
msgDayPfx   DB '  Dec-$'
msgSp2      DB '  $'
msgPLab     DB ' Laboratory number (1=A-101 2=B-204 3=C-108 4=D-302 5=E-105): $'
msgBadLab   DB ' Invalid laboratory. Enter a digit from 1 to 5.',CR,LF,'$'
msgPDay     DB ' Day of December 2026 (01-31): $'
msgBadDay   DB ' Invalid day. Enter two digits, 01 to 31.',CR,LF,'$'

msgBlocked  DB CR,LF,' RESULT: BLOCKED - Duplicate booking (conflicts with RES-$'
msgBlocked2 DB ').',CR,LF,'         Existing booking time: $'
msgAccepted DB CR,LF,' RESULT: ACCEPTED - no conflicting active reservation.',CR,LF,'$'

msgTestHdr1 DB CR,LF,' --- Test group 1: timesOverlap (expected result shown) ---',CR,LF,'$'
msgTestHdr2 DB CR,LF,' --- Test group 2: start must be before end ---',CR,LF,'$'
msgDot      DB '. $'
msgArrow    DB ' => $'
sConflict   DB 'CONFLICT   $'
sNoConflict DB 'NO CONFLICT$'
sValid      DB 'VALID      $'
sInvalid    DB 'INVALID    $'
msgPass     DB '  [PASS]',CR,LF,'$'
msgFail     DB '  [FAIL]',CR,LF,'$'
msgTotal    DB CR,LF,' Tests passed: $'
msgOf       DB ' of $'
msgAllOk    DB CR,LF,' ALL TESTS PASSED',CR,LF,'$'
msgSomeBad  DB CR,LF,' SOME TESTS FAILED',CR,LF,'$'

sConf       DB 'Confirmed$'
sPend       DB 'Pending  $'
sCanc       DB 'Cancelled$'

; ======================================================================
.CODE
; ======================================================================
MAIN PROC
    MOV AX, @DATA               ; initialise the data segment register
    MOV DS, AX

MENU_LOOP:
    LEA DX, msgMenu
    CALL PRINT_STR
    MOV AH, 01h                 ; read one character (with echo)
    INT 21h                     ; AL = key pressed
    CALL NEWLINE

    CMP AL, '1'
    JNE NOT_1
    CALL OPT_COMPARE
    JMP MENU_LOOP
NOT_1:
    CMP AL, '2'
    JNE NOT_2
    CALL OPT_CHECK_TABLE
    JMP MENU_LOOP
NOT_2:
    CMP AL, '3'
    JNE NOT_3
    CALL RUN_TESTS
    JMP MENU_LOOP
NOT_3:
    CMP AL, '4'
    JE  EXIT_PGM
    LEA DX, msgBadChoice
    CALL PRINT_STR
    JMP MENU_LOOP

EXIT_PGM:
    LEA DX, msgBye
    CALL PRINT_STR
    MOV AH, 4Ch                 ; DOS function: terminate program
    MOV AL, 0                   ; return code 0
    INT 21h
MAIN ENDP

; ======================================================================
;  CORE LOGIC
; ======================================================================

; ----------------------------------------------------------------------
; TIMES_OVERLAP   (= timesOverlap() in labSyncService.ts)
;   In : startA, endA, startB, endB  (words, minutes since midnight)
;   Out: AL = 1 if the ranges overlap, AL = 0 otherwise
;   Rule: overlap  <=>  startA < endB  AND  startB < endA
;   JAE (jump if above or equal, UNSIGNED) is taken when NOT "below",
;   so equality (touching ranges) correctly gives NO overlap.
; ----------------------------------------------------------------------
TIMES_OVERLAP PROC
    MOV AX, startA
    CMP AX, endB                ; compare startA with endB
    JAE NO_OVL                  ; startA >= endB  -> cannot overlap
    MOV AX, startB
    CMP AX, endA                ; compare startB with endA
    JAE NO_OVL                  ; startB >= endA  -> cannot overlap
    MOV AL, 1                   ; both tests passed -> overlap
    RET
NO_OVL:
    MOV AL, 0
    RET
TIMES_OVERLAP ENDP

; ----------------------------------------------------------------------
; RANGE_VALID     (= "toMinutes(start) >= toMinutes(end)" check)
;   In : AX = start minutes, BX = end minutes
;   Out: AL = 1 if start < end (valid), AL = 0 otherwise
; ----------------------------------------------------------------------
RANGE_VALID PROC
    CMP AX, BX
    JAE RV_BAD                  ; start >= end -> invalid
    MOV AL, 1
    RET
RV_BAD:
    MOV AL, 0
    RET
RANGE_VALID ENDP

; ======================================================================
;  MENU OPTION 1 - compare two ranges typed by the user
; ======================================================================
OPT_COMPARE PROC
    LEA DX, msgRangeA
    CALL PRINT_STR
    LEA DX, pStart
    CALL READ_TIME
    MOV startA, AX
    LEA DX, pEnd
    CALL READ_TIME
    MOV endA, AX
    MOV AX, startA
    MOV BX, endA
    CALL RANGE_VALID
    CMP AL, 1
    JNE OC_BAD

    LEA DX, msgRangeB
    CALL PRINT_STR
    LEA DX, pStart
    CALL READ_TIME
    MOV startB, AX
    LEA DX, pEnd
    CALL READ_TIME
    MOV endB, AX
    MOV AX, startB
    MOV BX, endB
    CALL RANGE_VALID
    CMP AL, 1
    JNE OC_BAD

    CALL NEWLINE                ; show both ranges with their durations
    LEA DX, msgLabA
    CALL PRINT_STR
    MOV AX, startA
    MOV BX, endA
    CALL SHOW_RANGE
    LEA DX, msgLabB
    CALL PRINT_STR
    MOV AX, startB
    MOV BX, endB
    CALL SHOW_RANGE

    CALL TIMES_OVERLAP          ; the core test
    CMP AL, 1
    JE  OC_CONFLICT

    LEA DX, msgNoConf
    CALL PRINT_STR
    MOV AX, startB              ; extra info: touching ranges?
    CMP AX, endA                ; startB == endA ?
    JE  OC_TOUCH
    MOV AX, startA
    CMP AX, endB                ; startA == endB ?
    JE  OC_TOUCH
    RET
OC_TOUCH:
    LEA DX, msgTouch
    CALL PRINT_STR
    RET
OC_CONFLICT:
    LEA DX, msgConflict
    CALL PRINT_STR
    RET
OC_BAD:
    LEA DX, msgBadRange
    CALL PRINT_STR
    RET
OPT_COMPARE ENDP

; ======================================================================
;  MENU OPTION 2 - check a request against the reservation table
;  (mirrors step 1 of validateReservationRequest: same lab, same date,
;   status not Cancelled, times overlap -> "Duplicate booking blocked")
; ======================================================================
OPT_CHECK_TABLE PROC
    CALL SHOW_TABLE
    CALL READ_LAB               ; reqLab
    CALL READ_DAY               ; reqDay
    LEA DX, pStart
    CALL READ_TIME
    MOV startA, AX              ; requested start
    LEA DX, pEnd
    CALL READ_TIME
    MOV endA, AX                ; requested end

    MOV AX, startA
    MOV BX, endA
    CALL RANGE_VALID
    CMP AL, 1
    JE  OT_START
    LEA DX, msgBadRange
    CALL PRINT_STR
    RET

OT_START:
    LEA SI, resTable            ; SI -> first record
    MOV CX, RES_COUNT           ; CX = records left
OT_LOOP:
    CMP WORD PTR [SI+8], 2      ; status == Cancelled ?
    JE  OT_NEXT                 ; yes -> ignore this record
    MOV AX, [SI]                ; record lab
    CMP AX, reqLab
    JNE OT_NEXT                 ; different lab
    MOV AX, [SI+2]              ; record day
    CMP AX, reqDay
    JNE OT_NEXT                 ; different date
    MOV AX, [SI+4]              ; same lab + date: copy existing times
    MOV startB, AX
    MOV AX, [SI+6]
    MOV endB, AX
    CALL TIMES_OVERLAP          ; AL = 1 on conflict
    CMP AL, 1
    JE  OT_CONFLICT
OT_NEXT:
    ADD SI, RECSIZE             ; advance to next record
    LOOP OT_LOOP                ; CX = CX - 1, repeat while CX <> 0

    LEA DX, msgAccepted         ; loop finished: no conflict found
    CALL PRINT_STR
    RET

OT_CONFLICT:
    LEA DX, msgBlocked
    CALL PRINT_STR
    MOV AX, [SI+10]
    CALL PRINT_NUM              ; reservation number
    LEA DX, msgBlocked2
    CALL PRINT_STR
    MOV AX, startB
    MOV BX, endB
    CALL SHOW_RANGE
    RET
OPT_CHECK_TABLE ENDP

; ======================================================================
;  MENU OPTION 3 - built-in test cases (expected vs actual)
; ======================================================================
RUN_TESTS PROC
    MOV passCnt, 0
    MOV testNo, 0

    LEA DX, msgTestHdr1
    CALL PRINT_STR
    LEA SI, ovlTests
    MOV CX, OVL_COUNT
RT_OVL:
    MOV AX, [SI]
    MOV startA, AX
    MOV AX, [SI+2]
    MOV endA, AX
    MOV AX, [SI+4]
    MOV startB, AX
    MOV AX, [SI+6]
    MOV endB, AX
    CALL TIMES_OVERLAP          ; AL = actual result
    MOV AH, 0
    MOV BX, AX                  ; BX = actual (kept for printing)

    INC testNo
    MOV AX, testNo
    CALL PRINT_NUM
    LEA DX, msgDot
    CALL PRINT_STR
    MOV DX, [SI+10]             ; description text
    CALL PRINT_STR
    LEA DX, msgArrow
    CALL PRINT_STR
    LEA DX, sNoConflict
    CMP BX, 0
    JE  RT_O_SHOW
    LEA DX, sConflict
RT_O_SHOW:
    CALL PRINT_STR
    MOV AX, BX                  ; AX = actual
    MOV BX, [SI+8]              ; BX = expected
    CALL SCORE                  ; prints [PASS]/[FAIL]
    ADD SI, 12
    LOOP RT_OVL

    LEA DX, msgTestHdr2
    CALL PRINT_STR
    LEA SI, rngTests
    MOV CX, RNG_COUNT
RT_RNG:
    MOV AX, [SI]
    MOV BX, [SI+2]
    CALL RANGE_VALID            ; AL = actual (1 valid / 0 invalid)
    MOV AH, 0
    MOV BX, AX                  ; BX = actual

    INC testNo
    MOV AX, testNo
    CALL PRINT_NUM
    LEA DX, msgDot
    CALL PRINT_STR
    MOV DX, [SI+6]
    CALL PRINT_STR
    LEA DX, msgArrow
    CALL PRINT_STR
    LEA DX, sInvalid
    CMP BX, 0
    JE  RT_R_SHOW
    LEA DX, sValid
RT_R_SHOW:
    CALL PRINT_STR
    MOV AX, BX
    MOV BX, [SI+4]
    CALL SCORE
    ADD SI, 8
    LOOP RT_RNG

    LEA DX, msgTotal            ; summary line
    CALL PRINT_STR
    MOV AX, passCnt
    CALL PRINT_NUM
    LEA DX, msgOf
    CALL PRINT_STR
    MOV AX, testNo
    CALL PRINT_NUM
    CALL NEWLINE
    MOV AX, passCnt
    CMP AX, testNo
    JNE RT_BAD
    LEA DX, msgAllOk
    CALL PRINT_STR
    RET
RT_BAD:
    LEA DX, msgSomeBad
    CALL PRINT_STR
    RET
RUN_TESTS ENDP

; ----------------------------------------------------------------------
; SCORE : In AX = actual, BX = expected.  Prints [PASS] / [FAIL]
;         and increments passCnt when they are equal.
; ----------------------------------------------------------------------
SCORE PROC
    PUSH DX
    CMP AX, BX
    JNE SC_FAIL
    INC passCnt
    LEA DX, msgPass
    JMP SC_PRINT
SC_FAIL:
    LEA DX, msgFail
SC_PRINT:
    CALL PRINT_STR
    POP DX
    RET
SCORE ENDP

; ======================================================================
;  INPUT ROUTINES
; ======================================================================

; ----------------------------------------------------------------------
; READ_LINE : In DX = prompt. Prints the prompt, reads a line into inbuf
;             with DOS buffered input (INT 21h, AH=0Ah).
; ----------------------------------------------------------------------
READ_LINE PROC
    CALL PRINT_STR
    LEA DX, inbuf
    MOV AH, 0Ah
    INT 21h
    CALL NEWLINE
    RET
READ_LINE ENDP

; ----------------------------------------------------------------------
; PARSE2 : In SI -> two ASCII digits.  Out AL = 0..99, CF=1 if not digits
;          value = tens*10 + ones      (MUL BL, then ADD)
;          Destroys AX, BL, CL.
; ----------------------------------------------------------------------
PARSE2 PROC
    MOV AL, [SI]
    SUB AL, '0'                 ; ASCII -> number
    CMP AL, 9
    JA  P2_BAD                  ; unsigned: also catches chars below '0'
    MOV BL, 10
    MUL BL                      ; AX = tens * 10
    MOV CL, AL                  ; keep tens*10
    MOV AL, [SI+1]
    SUB AL, '0'
    CMP AL, 9
    JA  P2_BAD
    ADD AL, CL                  ; AL = tens*10 + ones
    CLC                         ; CF = 0 -> success
    RET
P2_BAD:
    STC                         ; CF = 1 -> error
    RET
PARSE2 ENDP

; ----------------------------------------------------------------------
; READ_TIME  (= toMinutes() )  In DX = prompt.  Out AX = minutes (0..1439)
;   Reads "HH:MM", validates it (HH 0-23, MM 0-59) and re-asks on error.
;   minutes = HH * 60 + MM
; ----------------------------------------------------------------------
READ_TIME PROC
RT_AGAIN:
    PUSH DX                     ; keep prompt address
    CALL READ_LINE
    POP DX
    CMP inbuf[1], 5             ; exactly 5 characters typed?
    JNE RTM_BAD
    CMP inbuf[4], ':'           ; 3rd character must be ':'
    JNE RTM_BAD
    LEA SI, inbuf
    ADD SI, 2                   ; SI -> first typed character
    CALL PARSE2                 ; hours
    JC  RTM_BAD
    CMP AL, 23
    JA  RTM_BAD
    MOV hh, AL
    LEA SI, inbuf
    ADD SI, 5                   ; SI -> minutes digits
    CALL PARSE2
    JC  RTM_BAD
    CMP AL, 59
    JA  RTM_BAD
    MOV mm, AL
    MOV AL, hh
    MOV AH, 0
    MOV BL, 60
    MUL BL                      ; AX = HH * 60
    MOV CL, mm
    MOV CH, 0
    ADD AX, CX                  ; AX = HH*60 + MM
    RET
RTM_BAD:
    PUSH DX
    LEA DX, msgBadTime
    CALL PRINT_STR
    POP DX
    JMP RT_AGAIN
READ_TIME ENDP

; ----------------------------------------------------------------------
; READ_LAB : asks for a lab number 1..5 -> reqLab
; ----------------------------------------------------------------------
READ_LAB PROC
RL_AGAIN:
    LEA DX, msgPLab
    CALL PRINT_STR
    MOV AH, 01h
    INT 21h                     ; AL = typed digit
    CALL NEWLINE
    SUB AL, '0'
    CMP AL, 1
    JB  RL_BAD
    CMP AL, 5
    JA  RL_BAD
    MOV AH, 0
    MOV reqLab, AX
    RET
RL_BAD:
    LEA DX, msgBadLab
    CALL PRINT_STR
    JMP RL_AGAIN
READ_LAB ENDP

; ----------------------------------------------------------------------
; READ_DAY : asks for a day 01..31 (December 2026) -> reqDay
; ----------------------------------------------------------------------
READ_DAY PROC
RD_AGAIN:
    LEA DX, msgPDay
    CALL READ_LINE
    CMP inbuf[1], 2             ; exactly two digits?
    JNE RD_BAD
    LEA SI, inbuf
    ADD SI, 2
    CALL PARSE2
    JC  RD_BAD
    CMP AL, 1
    JB  RD_BAD
    CMP AL, 31
    JA  RD_BAD
    MOV AH, 0
    MOV reqDay, AX
    RET
RD_BAD:
    LEA DX, msgBadDay
    CALL PRINT_STR
    JMP RD_AGAIN
READ_DAY ENDP

; ======================================================================
;  OUTPUT ROUTINES  (all preserve the registers they use)
; ======================================================================

; PRINT_STR : print the '$'-terminated string at DS:DX
PRINT_STR PROC
    PUSH AX
    MOV AH, 09h
    INT 21h
    POP AX
    RET
PRINT_STR ENDP

; PRINT_CHAR : print the character in DL
PRINT_CHAR PROC
    PUSH AX
    MOV AH, 02h
    INT 21h
    POP AX
    RET
PRINT_CHAR ENDP

; NEWLINE : print carriage return + line feed
NEWLINE PROC
    PUSH DX
    MOV DL, CR
    CALL PRINT_CHAR
    MOV DL, LF
    CALL PRINT_CHAR
    POP DX
    RET
NEWLINE ENDP

; PRINT_NUM : print AX as an unsigned decimal number
;   Repeated DIV by 10 gives the digits in reverse order; they are
;   pushed on the stack and popped back to print them left to right.
PRINT_NUM PROC
    PUSH AX
    PUSH BX
    PUSH CX
    PUSH DX
    MOV CX, 0                   ; digit counter
    MOV BX, 10
PN_DIV:
    MOV DX, 0                   ; DX:AX / BX
    DIV BX                      ; AX = quotient, DX = remainder (digit)
    PUSH DX
    INC CX
    CMP AX, 0
    JNE PN_DIV
PN_OUT:
    POP DX
    ADD DL, '0'                 ; number -> ASCII
    CALL PRINT_CHAR
    LOOP PN_OUT
    POP DX
    POP CX
    POP BX
    POP AX
    RET
PRINT_NUM ENDP

; PRINT_2DIG : print AL (0..99) as two digits, e.g. 5 -> "05"
PRINT_2DIG PROC
    PUSH AX
    PUSH BX
    PUSH DX
    MOV AH, 0
    MOV BL, 10
    DIV BL                      ; AL = tens, AH = ones
    MOV BH, AH
    MOV DL, AL
    ADD DL, '0'
    CALL PRINT_CHAR
    MOV DL, BH
    ADD DL, '0'
    CALL PRINT_CHAR
    POP DX
    POP BX
    POP AX
    RET
PRINT_2DIG ENDP

; PRINT_TIME : print AX (minutes since midnight) as HH:MM
;   minutes / 60 = hours (AL), remainder = minutes (AH)
PRINT_TIME PROC
    PUSH AX
    PUSH BX
    PUSH DX
    MOV BL, 60
    DIV BL                      ; AL = hours, AH = minutes
    MOV BH, AH                  ; save minutes
    MOV AH, 0
    CALL PRINT_2DIG             ; hours
    MOV DL, ':'
    CALL PRINT_CHAR
    MOV AL, BH
    CALL PRINT_2DIG             ; minutes
    POP DX
    POP BX
    POP AX
    RET
PRINT_TIME ENDP

; SHOW_RANGE : In AX = start, BX = end.  Prints "HH:MM - HH:MM (duration N min)"
;   duration = end - start   (SUB)
SHOW_RANGE PROC
    PUSH AX
    PUSH BX
    PUSH DX
    CALL PRINT_TIME             ; start
    LEA DX, msgDash
    CALL PRINT_STR
    PUSH AX
    MOV AX, BX
    CALL PRINT_TIME             ; end
    POP AX
    LEA DX, msgParen
    CALL PRINT_STR
    SUB BX, AX                  ; BX = end - start
    MOV AX, BX
    CALL PRINT_NUM
    LEA DX, msgMin
    CALL PRINT_STR
    POP DX
    POP BX
    POP AX
    RET
SHOW_RANGE ENDP

; SHOW_TABLE : list every record of resTable
SHOW_TABLE PROC
    PUSH AX
    PUSH BX
    PUSH CX
    PUSH DX
    PUSH SI
    LEA DX, msgTblHdr
    CALL PRINT_STR
    LEA SI, resTable
    MOV CX, RES_COUNT
ST_LOOP:
    LEA DX, msgResPfx
    CALL PRINT_STR
    MOV AX, [SI+10]             ; id
    CALL PRINT_NUM
    LEA DX, msgLabPfx
    CALL PRINT_STR
    MOV AX, [SI]                ; lab
    CALL PRINT_NUM
    LEA DX, msgDayPfx
    CALL PRINT_STR
    MOV AX, [SI+2]              ; day
    CALL PRINT_2DIG
    LEA DX, msgSp2
    CALL PRINT_STR
    MOV AX, [SI+4]
    MOV BX, [SI+6]
    CALL PRINT_TIME             ; start
    LEA DX, msgDash
    CALL PRINT_STR
    MOV AX, BX
    CALL PRINT_TIME             ; end
    LEA DX, msgSp2
    CALL PRINT_STR
    MOV BX, [SI+8]              ; status index 0/1/2
    SHL BX, 1                   ; x2 : each table entry is one word
    MOV DX, statusPtr[BX]
    CALL PRINT_STR
    CALL NEWLINE
    ADD SI, RECSIZE
    LOOP ST_LOOP
    POP SI
    POP DX
    POP CX
    POP BX
    POP AX
    RET
SHOW_TABLE ENDP

END MAIN
