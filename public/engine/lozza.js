//
// https://github.com/op12no2/lozza
//

const BUILD = "12.0";

//{{{  constants

const BENCH_DEPTH = 12;

const INT32_MAX =  2147483647;
const INT32_MIN = -2147483648;

const UINT32_MAX = 4294967295;

const NET_QA      = 255;
const NET_QB      = 64;
const NET_QAB     = NET_QA * NET_QB;
const NET_SCALE   = 210;
const NET_I_SIZE  = 768;
const NET_H1_SIZE = 256;
const NET_OB      = 8;  // output buckets by piece count: (pieces - 2) / 4

const MATERIAL = new Int32Array([0,100,394,388,588,1207,10000]);

const MAX_PLY         = 128;
const MAX_MOVES       = 256;
const INF             = 32000;
const MATE            = 31000;
const MINMATE         = 30000;
const NODES_HARD_MULT = 20;     // go nodes n: soft limit n (between id iterations), hard limit n*20 (mid search)
const TTSCORE_UNKNOWN = INF + 1;
const EMPTY           = 0;

const WHITE = 0x0;
const BLACK = 0x8;

const PIECE_MASK  = 0x7;
const COLOR_MASK  = 0x8;
const COLOUR_MASK = 0x8;

const TT_EMPTY = 0;
const TT_EXACT = 1;
const TT_BETA  = 2;
const TT_ALPHA = 3;

const BASE_HASH       = UINT32_MAX;
const BASE_PROMOTES   = BASE_HASH       - 1000;
const BASE_GOODTAKES  = BASE_PROMOTES   - 1000;
const BASE_EVENTAKES  = BASE_GOODTAKES  - 1000;
const BASE_EPTAKES    = BASE_EVENTAKES  - 1000;
const BASE_MATEKILLER = BASE_EPTAKES    - 1000;
const BASE_MYKILLERS  = BASE_MATEKILLER - 1000;
const BASE_GPKILLERS  = BASE_MYKILLERS  - 1000;
const BASE_CASTLING   = BASE_GPKILLERS  - 1000;
const BASE_BADTAKES   = BASE_CASTLING   - 1000;
const BASE_HISSLIDE   = (UINT32_MAX >>> 1) - 10000;
const BASE_SLIDE      = 100;
const BASE_PRUNABLE   = BASE_BADTAKES;

const MOVE_TO_BITS     = 0;
const MOVE_FR_BITS     = 8;
const MOVE_TOOBJ_BITS  = 16;
const MOVE_FROBJ_BITS  = 20;
const MOVE_PROMAS_BITS = 29;

const MOVE_TO_MASK      = 0x000000FF;
const MOVE_FR_MASK      = 0x0000FF00;
const MOVE_TOOBJ_MASK   = 0x000F0000;
const MOVE_FROBJ_MASK   = 0x00F00000;
const MOVE_LEGAL_MASK   = 0x01000000;
const MOVE_EPTAKE_MASK  = 0x02000000;
const MOVE_EPMAKE_MASK  = 0x04000000;
const MOVE_CASTLE_MASK  = 0x08000000;
const MOVE_PROMOTE_MASK = 0x10000000;
const MOVE_PROMAS_MASK  = 0x60000000;  // NBRQ

const MOVE_CLEAN_MASK   = (~MOVE_LEGAL_MASK & 0xFFFFFFFF) | 0;
const MOVE_SPECIAL_MASK = MOVE_CASTLE_MASK | MOVE_PROMOTE_MASK | MOVE_EPTAKE_MASK | MOVE_EPMAKE_MASK; // need extra work in make move
const MOVE_NOISY_MASK   = MOVE_TOOBJ_MASK | MOVE_EPTAKE_MASK;

const PAWN   = 1;
const KNIGHT = 2;
const BISHOP = 3;
const ROOK   = 4;
const QUEEN  = 5;
const KING   = 6;
const EDGE   = 7;
const NO_Z   = 8;

const W_PAWN   = PAWN;
const W_KNIGHT = KNIGHT;
const W_BISHOP = BISHOP;
const W_ROOK   = ROOK;
const W_QUEEN  = QUEEN;
const W_KING   = KING;

const B_PAWN   = PAWN   | BLACK;
const B_KNIGHT = KNIGHT | BLACK;
const B_BISHOP = BISHOP | BLACK;
const B_ROOK   = ROOK   | BLACK;
const B_QUEEN  = QUEEN  | BLACK;
const B_KING   = KING   | BLACK;

//
//                                E === EMPTY, X = OFF BOARD, - === CANNOT HAPPEN
//
//                                0  1  2  3  4  5  6  7  8  9  10 11 12 13 14 15
//                                E  W  W  W  W  W  W  X  -  B  B  B  B  B  B  -
//                                E  P  N  B  R  Q  K  X  -  P  N  B  R  Q  K  -
//

const IS_O      = new Uint8Array([0, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1, 0]);
const IS_E      = new Uint8Array([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
const IS_OE     = new Uint8Array([1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1, 0]);

const IS_P      = new Uint8Array([0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]);
const IS_N      = new Uint8Array([0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0]);
const IS_NBRQKE = new Uint8Array([1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 0]);
const IS_RQKE   = new Uint8Array([1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0]);
const IS_QKE    = new Uint8Array([1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0]);
const IS_K      = new Uint8Array([0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0]);
const IS_KN     = new Uint8Array([0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0]);

const IS_W      = new Uint8Array([0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
const IS_WNK    = new Uint8Array([0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
const IS_WE     = new Uint8Array([1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
const IS_WP     = new Uint8Array([0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
const IS_WN     = new Uint8Array([0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
const IS_WNBRQ  = new Uint8Array([0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
const IS_WB     = new Uint8Array([0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
const IS_WBQ    = new Uint8Array([0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
const IS_WRQ    = new Uint8Array([0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
const IS_WQ     = new Uint8Array([0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);

const IS_B      = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0]);
const IS_BNK    = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0]);
const IS_BE     = new Uint8Array([1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0]);
const IS_BP     = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]);
const IS_BN     = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0]);
const IS_BNBRQ  = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0]);
const IS_BB     = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0]);
const IS_BBQ    = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0]);
const IS_BRQ    = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0]);
const IS_BQ     = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0]);

const W_PROMOTE_SQ = new Uint8Array([0,26, 27, 28, 29, 30, 31, 32, 33]);
const B_PROMOTE_SQ = new Uint8Array([0,110,111,112,113,114,115,116,117]);

const A1 = 110, B1 = 111, C1 = 112, D1 = 113, E1 = 114, F1 = 115, G1 = 116, H1 = 117;
const A8 = 26,  B8 = 27,  C8 = 28,  D8 = 29,  E8 = 30,  F8 = 31,  G8 = 32,  H8 = 33;

const SQA1 = 110, SQB1 = 111, SQC1 = 112, SQD1 = 113, SQE1 = 114, SQF1 = 115, SQG1 = 116, SQH1 = 117;
const SQA2 = 98,  SQB2 = 99,  SQC2 = 100, SQD2 = 101, SQE2 = 102, SQF2 = 103, SQG2 = 104, SQH2 = 105;
const SQA3 = 86,  SQB3 = 87,  SQC3 = 88,  SQD3 = 89,  SQE3 = 90,  SQF3 = 91,  SQG3 = 92,  SQH3 = 93;
const SQA4 = 74,  SQB4 = 75,  SQC4 = 76,  SQD4 = 77,  SQE4 = 78,  SQF4 = 79,  SQG4 = 80,  SQH4 = 81;
const SQA5 = 62,  SQB5 = 63,  SQC5 = 64,  SQD5 = 65,  SQE5 = 66,  SQF5 = 67,  SQG5 = 68,  SQH5 = 69;
const SQA6 = 50,  SQB6 = 51,  SQC6 = 52,  SQD6 = 53,  SQE6 = 54,  SQF6 = 55,  SQG6 = 56,  SQH6 = 57;
const SQA7 = 38,  SQB7 = 39,  SQC7 = 40,  SQD7 = 41,  SQE7 = 42,  SQF7 = 43,  SQG7 = 44,  SQH7 = 45;
const SQA8 = 26,  SQB8 = 27,  SQC8 = 28,  SQD8 = 29,  SQE8 = 30,  SQF8 = 31,  SQG8 = 32,  SQH8 = 33;

const MOVE_E1G1 = MOVE_CASTLE_MASK | (W_KING << MOVE_FROBJ_BITS) | (E1 << MOVE_FR_BITS) | G1;
const MOVE_E1C1 = MOVE_CASTLE_MASK | (W_KING << MOVE_FROBJ_BITS) | (E1 << MOVE_FR_BITS) | C1;
const MOVE_E8G8 = MOVE_CASTLE_MASK | (B_KING << MOVE_FROBJ_BITS) | (E8 << MOVE_FR_BITS) | G8;
const MOVE_E8C8 = MOVE_CASTLE_MASK | (B_KING << MOVE_FROBJ_BITS) | (E8 << MOVE_FR_BITS) | C8;

const QPRO = (QUEEN-2)  << MOVE_PROMAS_BITS | MOVE_PROMOTE_MASK;
const RPRO = (ROOK-2)   << MOVE_PROMAS_BITS | MOVE_PROMOTE_MASK;
const BPRO = (BISHOP-2) << MOVE_PROMAS_BITS | MOVE_PROMOTE_MASK;
const NPRO = (KNIGHT-2) << MOVE_PROMAS_BITS | MOVE_PROMOTE_MASK;

const WHITE_RIGHTS_KING  = 0x00000001;
const WHITE_RIGHTS_QUEEN = 0x00000002;
const BLACK_RIGHTS_KING  = 0x00000004;
const BLACK_RIGHTS_QUEEN = 0x00000008;
const WHITE_RIGHTS       = WHITE_RIGHTS_QUEEN | WHITE_RIGHTS_KING;
const BLACK_RIGHTS       = BLACK_RIGHTS_QUEEN | BLACK_RIGHTS_KING;

const MASK_RIGHTS = new Int8Array([
  15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15,
  15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15,
  15, 15, ~8, 15, 15, 15, ~12,15, 15, ~4, 15, 15,
  15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15,
  15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15,
  15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15,
  15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15,
  15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15,
  15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15,
  15, 15, ~2, 15, 15, 15, ~3, 15, 15, ~1, 15, 15,
  15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15,
  15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15
]);

const RANK_VECTOR = new Uint8Array([0,1,2,2,4,5,6]);  // for move sorting

const B88 = new Uint8Array([
  26, 27, 28, 29, 30, 31, 32, 33,
  38, 39, 40, 41, 42, 43, 44, 45,
  50, 51, 52, 53, 54, 55, 56, 57,
  62, 63, 64, 65, 66, 67, 68, 69,
  74, 75, 76, 77, 78, 79, 80, 81,
  86, 87, 88, 89, 90, 91, 92, 93,
  98, 99, 100,101,102,103,104,105,
  110,111,112,113,114,115,116,117
]);

const COORDS = [
  '??', '??', '??', '??', '??', '??', '??', '??', '??', '??', '??', '??',
  '??', '??', '??', '??', '??', '??', '??', '??', '??', '??', '??', '??',
  '??', '??', 'a8', 'b8', 'c8', 'd8', 'e8', 'f8', 'g8', 'h8', '??', '??',
  '??', '??', 'a7', 'b7', 'c7', 'd7', 'e7', 'f7', 'g7', 'h7', '??', '??',
  '??', '??', 'a6', 'b6', 'c6', 'd6', 'e6', 'f6', 'g6', 'h6', '??', '??',
  '??', '??', 'a5', 'b5', 'c5', 'd5', 'e5', 'f5', 'g5', 'h5', '??', '??',
  '??', '??', 'a4', 'b4', 'c4', 'd4', 'e4', 'f4', 'g4', 'h4', '??', '??',
  '??', '??', 'a3', 'b3', 'c3', 'd3', 'e3', 'f3', 'g3', 'h3', '??', '??',
  '??', '??', 'a2', 'b2', 'c2', 'd2', 'e2', 'f2', 'g2', 'h2', '??', '??',
  '??', '??', 'a1', 'b1', 'c1', 'd1', 'e1', 'f1', 'g1', 'h1', '??', '??',
  '??', '??', '??', '??', '??', '??', '??', '??', '??', '??', '??', '??',
  '??', '??', '??', '??', '??', '??', '??', '??', '??', '??', '??', '??'
];

const NAMES    = ['-','P','N','B','R','Q','K','-'];
const PROMOTES = ['n','b','r','q'];                  // 0-3 encoded in move

const RANK = new Uint8Array([
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 8, 8, 8, 8, 8, 8, 8, 8, 0, 0,
  0, 0, 7, 7, 7, 7, 7, 7, 7, 7, 0, 0,
  0, 0, 6, 6, 6, 6, 6, 6, 6, 6, 0, 0,
  0, 0, 5, 5, 5, 5, 5, 5, 5, 5, 0, 0,
  0, 0, 4, 4, 4, 4, 4, 4, 4, 4, 0, 0,
  0, 0, 3, 3, 3, 3, 3, 3, 3, 3, 0, 0,
  0, 0, 2, 2, 2, 2, 2, 2, 2, 2, 0, 0,
  0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
]);

const FILE = new Uint8Array([
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 0, 0,
  0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 0, 0,
  0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 0, 0,
  0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 0, 0,
  0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 0, 0,
  0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 0, 0,
  0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 0, 0,
  0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);

const NULL144 = new Uint8Array(144);

const MAP = Object.seal({
  'p': B_PAWN,
  'n': B_KNIGHT,
  'b': B_BISHOP,
  'r': B_ROOK,
  'q': B_QUEEN,
  'k': B_KING,
  'P': W_PAWN,
  'N': W_KNIGHT,
  'B': W_BISHOP,
  'R': W_ROOK,
  'Q': W_QUEEN,
  'K': W_KING
});

const UMAP = Object.seal({
  9:  'p',
  10: 'n',
  11: 'b',
  12: 'r',
  13: 'q',
  14: 'k',
  1:  'P',
  2:  'N',
  3:  'B',
  4:  'R',
  5:  'Q',
  6:  'K'
});

const RANK2W = new Uint8Array([
  0, 0, 0, 0,  0,  0,  0,  0,  0,  0, 0, 0,
  0, 0, 0, 0,  0,  0,  0,  0,  0,  0, 0, 0,
  0, 0, 7, 14, 21, 28, 28, 21, 14, 7, 0, 0,
  0, 0, 6, 12, 18, 24, 24, 18, 12, 6, 0, 0,
  0, 0, 5, 10, 15, 20, 20, 15, 10, 5, 0, 0,
  0, 0, 4, 8,  12, 16, 16, 12, 8,  4, 0, 0,
  0, 0, 3, 6,  9,  12, 12, 9,  6,  3, 0, 0,
  0, 0, 2, 4,  6,  8,  8,  6,  4,  2, 0, 0,
  0, 0, 1, 2,  3,  4,  4,  3,  2,  1, 0, 0,
  0, 0, 0, 0,  0,  0,  0,  0,  0,  0, 0, 0,
  0, 0, 0, 0,  0,  0,  0,  0,  0,  0, 0, 0,
  0, 0, 0, 0,  0,  0,  0,  0,  0,  0, 0, 0
]);

const RANK2B = new Uint8Array([
  0, 0, 0, 0,  0,  0,  0,  0,  0,  0, 0, 0,
  0, 0, 0, 0,  0,  0,  0,  0,  0,  0, 0, 0,
  0, 0, 0, 0,  0,  0,  0,  0,  0,  0, 0, 0,
  0, 0, 1, 2,  3,  4,  4,  3,  2,  1, 0, 0,
  0, 0, 2, 4,  6,  8,  8,  6,  4,  2, 0, 0,
  0, 0, 3, 6,  9,  12, 12, 9,  6,  3, 0, 0,
  0, 0, 4, 8,  12, 16, 16, 12, 8,  4, 0, 0,
  0, 0, 5, 10, 15, 20, 20, 15, 10, 5, 0, 0,
  0, 0, 6, 12, 18, 24, 24, 18, 12, 6, 0, 0,
  0, 0, 7, 14, 21, 28, 28, 21, 14, 7, 0, 0,
  0, 0, 0, 0,  0,  0,  0,  0,  0,  0, 0, 0,
  0, 0, 0, 0,  0,  0,  0,  0,  0,  0, 0, 0
]);

const CENTRE = new Uint8Array([
  0, 0, 0, 0,  0,  0,  0,  0,  0,  0, 0, 0,
  0, 0, 0, 0,  0,  0,  0,  0,  0,  0, 0, 0,
  0, 0, 1, 2,  3,  4,  4,  3,  2,  1, 0, 0,
  0, 0, 2, 4,  6,  8,  8,  6,  4,  2, 0, 0,
  0, 0, 3, 6,  9,  12, 12, 9,  6,  3, 0, 0,
  0, 0, 4, 8,  12, 16, 16, 12, 8,  4, 0, 0,
  0, 0, 4, 8,  12, 16, 16, 12, 8,  4, 0, 0,
  0, 0, 3, 6,  9,  12, 12, 9,  6,  3, 0, 0,
  0, 0, 2, 4,  6,  8,  8,  6,  4,  2, 0, 0,
  0, 0, 1, 2,  3,  4,  4,  3,  2,  1, 0, 0,
  0, 0, 0, 0,  0,  0,  0,  0,  0,  0, 0, 0,
  0, 0, 0, 0,  0,  0,  0,  0,  0,  0, 0, 0
]);

const SLIDE_SCORES = [
  NULL144,
  RANK2W, CENTRE, CENTRE, CENTRE, CENTRE, CENTRE,
  NULL144,
  NULL144,
  RANK2B, CENTRE, CENTRE, CENTRE, CENTRE, CENTRE
];

//}}}
//{{{  utils

function seal (o) {
  Object.seal(o);
}

function myround(x) {
  return Math.sign(x) * Math.round(Math.abs(x));
}

function now() {
  return performance.now() | 0;
}

//}}}
//{{{  prng
//
// https://en.wikipedia.org/wiki/Mersenne_Twister
//

let twisterList  = new Uint32Array(624);
let twisterIndex = 0;

//{{{  twisterInit

function twisterInit(seed) {

  const mt = twisterList;

  mt[0] = seed >>> 0;

  for (let i = 1; i < 624; i++) {
    mt[i] = (Math.imul(0x6C078965, mt[i - 1] ^ (mt[i - 1] >>> 30)) + i) >>> 0;
  }
}

//}}}
//{{{  twisterFill

function twisterFill() {

  const mt = twisterList;

  for (let i = 0; i < 624; i++) {
    let y = (mt[i] & 0x80000000) + (mt[(i + 1) % 624] & 0x7FFFFFFF);
    mt[i] = mt[(i + 397) % 624] ^ (y >>> 1);
    if (y % 2 !== 0) {
      mt[i] ^= 0x9908B0DF;
    }
  }
}

//}}}
//{{{  twisterRand

function twisterRand() {

  const mt = twisterList;

  if (twisterIndex === 0)
    twisterFill();

  let y = mt[twisterIndex];
  y ^= y >>> 11;
  y ^= (y << 7)  & 0x9D2C5680;
  y ^= (y << 15) & 0xEFC60000;
  y ^= y >>> 18;

  twisterIndex = (twisterIndex + 1) % 624;

  return y >>> 0;
}

//}}}

//{{{  initPrng

function initPrng () {

  twisterInit(0x9E3779B9);

}

//}}}
//}}}
//{{{  net

const NET_WEIGHTS_FILE = '/home/xyzzy/lozza/nets/ob8_w256/lozza-80/quantised.bin';  // ignore - only relevant for dev version

const IMAP = new Uint32Array(15 * 256);  // piece+colour -> offset into the flat weights, see initNet()

// The accumulator updates and the output layer run in WebAssembly SIMD (net.c).
// The weights and accumulators live in the wasm memory; the arrays below are i16 views
// of it, so the rest of the JS indexes them exactly as before.

const netWasm = (function () {
  const b64   = getNetWasm();  // at the end of the file, beside getWeights()
  const bytes = (typeof Buffer !== 'undefined') ? Buffer.from(b64, 'base64') : Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  return new WebAssembly.Instance(new WebAssembly.Module(bytes), {}).exports;
})();

const NET_W_BYTES   = NET_I_SIZE * NET_H1_SIZE * 2;
const NET_ACC_BYTES = MAX_PLY * 2 * NET_H1_SIZE * 2;
const NET_O_BYTES   = NET_H1_SIZE * 2 * NET_OB * 2;
const NET_HEAP      = netWasm.memory.grow(Math.ceil((2 * NET_W_BYTES + NET_ACC_BYTES + NET_O_BYTES) / 65536)) * 65536;

const net_h1_w_flat = new Int16Array(netWasm.memory.buffer, NET_HEAP,               NET_I_SIZE * NET_H1_SIZE);  // us
const net_h2_w_flat = new Int16Array(netWasm.memory.buffer, NET_HEAP + NET_W_BYTES, NET_I_SIZE * NET_H1_SIZE);  // them
const net_h1_b      = new Int32Array(NET_H1_SIZE);
const net_o_w       = new Int16Array(netWasm.memory.buffer, NET_HEAP + 2 * NET_W_BYTES + NET_ACC_BYTES, NET_H1_SIZE * 2 * NET_OB);  // bucket b at b*2*H1
const net_o_b       = new Int32Array(NET_OB);

// Each node owns the accumulators for its position. They all live in net_acc, one flat
// array so that v8 sees a constant base: node.acc1 is the offset of the us accumulator
// and node.acc2 the them accumulator (see initNodes()). makeMoveA() records what changed
// in the child node (ueType, ueArgs*) and marks it dirty. Nothing is computed until
// netEval() needs it; netRefresh() then walks up to the nearest clean ancestor and
// applies the recorded updates downwards, child = parent + delta.

const net_acc = new Int16Array(netWasm.memory.buffer, NET_HEAP + 2 * NET_W_BYTES, MAX_PLY * 2 * NET_H1_SIZE);

netWasm.init(net_h1_w_flat.byteOffset, net_h2_w_flat.byteOffset, net_acc.byteOffset, net_o_w.byteOffset, NET_H1_SIZE);

const UE_MOVE      = 1;
const UE_CAPTURE   = 2;
const UE_PROMOTE   = 3;
const UE_EPCAPTURE = 4;
const UE_CASTLE    = 5;
const UE_COPY      = 6;  // null move

//{{{  getWeightsBuffer()

function getWeightsBuffer() {

  const weightsB64 = getWeights();  // '' in the dev version, embedded at release time

  if (weightsB64 === '')
    return fs.readFileSync(NET_WEIGHTS_FILE);

  const b64 = weightsB64.replace(/\s+/g, "");

  if (typeof Buffer !== 'undefined' && Buffer.from) {
    // node
    return Buffer.from(b64, 'base64');
  }

  if (typeof atob !== 'undefined') {
    // browser
    const binStr = atob(b64);
    const n = binStr.length;
    const bytes = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      bytes[i] = binStr.charCodeAt(i);
    }
    return bytes;
  }

  // bare v8 (the standalone binary): decode by hand

  const T = new Uint8Array(128);
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

  for (let i=0; i < 64; i++)
    T[A.charCodeAt(i)] = i;

  let len = b64.length;

  while (len > 0 && b64[len-1] === '=')
    len--;

  const bytes = new Uint8Array((len * 3) >>> 2);

  let o    = 0;
  let acc  = 0;
  let bits = 0;

  for (let i=0; i < len; i++) {
    acc  = ((acc << 6) | T[b64.charCodeAt(i)]) & 0xFFFF;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes[o++] = (acc >>> bits) & 0xFF;
    }
  }

  return bytes;

}

//}}}
//{{{  netLoad

function netLoad () {

  let offset = 0;

  const buffer = getWeightsBuffer();

  const dataView = new Int16Array(
    buffer.buffer,
    buffer.byteOffset,
    buffer.byteLength >> 1
  );

  for (let i = 0; i < NET_I_SIZE; i++) {
    const lozIndex = bullet2lozza(i);
    const h = i * NET_H1_SIZE;
    for (let j = 0; j < NET_H1_SIZE; j++) {
      net_h1_w_flat[lozIndex            * NET_H1_SIZE + j] = dataView[h + j];  // us
      net_h2_w_flat[flipIndex(lozIndex) * NET_H1_SIZE + j] = dataView[h + j];  // them
    }
  }

  offset += NET_I_SIZE * NET_H1_SIZE;
  for (let i = 0; i < NET_H1_SIZE; i++) {
    net_h1_b[i] = dataView[offset + i];
  }

  offset += NET_H1_SIZE;
  for (let i = 0; i < NET_H1_SIZE * 2 * NET_OB; i++) {
    net_o_w[i] = dataView[offset + i];
  }

  offset += NET_H1_SIZE * 2 * NET_OB;
  for (let i = 0; i < NET_OB; i++) {
    net_o_b[i] = dataView[offset + i];
  }

}

//}}}
//{{{  flipIndex
//
// flipIndex
//
// Slow. Only use during init.
//

function flipIndex (index) {

  const piece         = (index / 64) | 0;
  const square        = index % 64;
  const flippedSquare = square ^ 56;
  const flippedPiece  = (piece + 6) % 12;
  const flippedIndex  = flippedPiece * 64 + flippedSquare;

  return flippedIndex;

}

//}}}
//{{{  bullet2lozza
//
// bullet index 0 is a1. Lozza index 0 is a8.
// The piece order is the same.
// Apply this when loading the weights from the bullet .bin file.
//
// Slow. Only use during init.
//

function bullet2lozza (index) {

  const piece        = (index / 64) | 0;
  const bulletSquare = index % 64;
  const lozzaSquare  = bulletSquare ^ 56;          // map a1 to a8 etc
  const lozzaIndex   = piece * 64 + lozzaSquare;

  return lozzaIndex;

}

//}}}

//{{{  netEval

function netEval(node, turn) {

  if (node.accDirty !== 0)
    netRefresh(node);

  if (turn === WHITE)
    return netEval2(node.acc1, node.acc2);
  else
    return netEval2(node.acc2, node.acc1);

}

function netEval2(o1, o2) {

  const b = (NET_OB === 1) ? 0 : ((wCount + bCount - 2) >> 2);

  let e2 = netWasm.eval(o1, o2, Math.imul(b, NET_H1_SIZE << 1)) | 0;

  e2 = (e2 / NET_QA) | 0;
  e2 = (e2 + (net_o_b[b] | 0)) | 0;
  e2 = Math.imul(e2, NET_SCALE | 0) | 0;
  e2 = (e2 / NET_QAB) | 0;

  return e2 | 0;

}

//}}}

//{{{  netRefresh
//
// Bring node's accumulators up to date. The parent must be clean first; the
// root is always clean after position(), so the walk up always terminates.
//

function netRefresh (node) {

  const parent = node.parentNode;

  if (parent.accDirty !== 0)
    netRefresh(parent);

  switch (node.ueType) {
    case UE_MOVE: {
      netMove(parent, node);
      break;
    }
    case UE_CAPTURE: {
      netCapture(parent, node);
      break;
    }
    case UE_PROMOTE: {
      netPromote(parent, node);
      break;
    }
    case UE_EPCAPTURE: {
      netEpCapture(parent, node);
      break;
    }
    case UE_CASTLE: {
      netCastle(parent, node);
      break;
    }
    case UE_COPY: {
      netCopy(parent, node);
      break;
    }
  }

  node.accDirty = 0;

}

//}}}
//{{{  netCopy

function netCopy (parent, node) {

  const N = NET_H1_SIZE | 0;

  net_acc.set(net_acc.subarray(parent.acc1, parent.acc1 + N + N), node.acc1);

}

//}}}
//{{{  netMove

function netMove (parent, node) {

  const frObj = node.ueArgs0 << 8;
  const from  = node.ueArgs1 | 0;
  const to    = node.ueArgs2 | 0;

  netWasm.addsub(node.acc1, parent.acc1, IMAP[frObj + to], IMAP[frObj + from]);

}

//}}}
//{{{  netCapture

function netCapture (parent, node) {

  const frObj = node.ueArgs0 << 8;
  const fr    = node.ueArgs1 | 0;
  const toObj = node.ueArgs2 << 8;
  const to    = node.ueArgs3 | 0;

  netWasm.addsubsub(node.acc1, parent.acc1, IMAP[frObj + to], IMAP[toObj + to], IMAP[frObj + fr]);

}

//}}}
//{{{  netPromote

function netPromote (parent, node) {

  const pawnObj    = node.ueArgs0 << 8;
  const pawnFr     = node.ueArgs1 | 0;
  const pawnTo     = node.ueArgs2 | 0;
  const captureObj = node.ueArgs3 << 8;
  const promoteObj = node.ueArgs4 << 8;

  if (captureObj !== 0)
    netWasm.addsubsub(node.acc1, parent.acc1, IMAP[promoteObj + pawnTo], IMAP[pawnObj + pawnFr], IMAP[captureObj + pawnTo]);
  else
    netWasm.addsub(node.acc1, parent.acc1, IMAP[promoteObj + pawnTo], IMAP[pawnObj + pawnFr]);

}

//}}}
//{{{  netEpCapture

function netEpCapture (parent, node) {

  const pawnObj        = node.ueArgs0 << 8;
  const pawnFr         = node.ueArgs1 | 0;
  const pawnTo         = node.ueArgs2 | 0;
  const pawnCaptureObj = node.ueArgs3 << 8;
  const ep             = node.ueArgs4 | 0;

  netWasm.addsubsub(node.acc1, parent.acc1, IMAP[pawnObj + pawnTo], IMAP[pawnObj + pawnFr], IMAP[pawnCaptureObj + ep]);

}

//}}}
//{{{  netCastle

function netCastle (parent, node) {

  const kingObj = node.ueArgs0 << 8;
  const kingFr  = node.ueArgs1 | 0;
  const kingTo  = node.ueArgs2 | 0;
  const rookObj = node.ueArgs3 << 8;
  const rookFr  = node.ueArgs4 | 0;
  const rookTo  = node.ueArgs5 | 0;

  netWasm.addaddsubsub(node.acc1, parent.acc1, IMAP[kingObj + kingTo], IMAP[rookObj + rookTo], IMAP[kingObj + kingFr], IMAP[rookObj + rookFr]);

}

//}}}

//{{{  initNet

function initNet () {

  // IMAP is used to map a piece+colour to an offset in the flat weights array.
  // Used when updating the accumulators.

  for (let i = 0; i < 64; i++) {

    const j = B88[i];

    IMAP[(W_PAWN << 8) + j]    =   (0 + (PAWN-1)   * 64 + i) * NET_H1_SIZE;
    IMAP[(W_KNIGHT << 8) + j]  =   (0 + (KNIGHT-1) * 64 + i) * NET_H1_SIZE;
    IMAP[(W_BISHOP << 8) + j]  =   (0 + (BISHOP-1) * 64 + i) * NET_H1_SIZE;
    IMAP[(W_ROOK << 8) + j]    =   (0 + (ROOK-1)   * 64 + i) * NET_H1_SIZE;
    IMAP[(W_QUEEN << 8) + j]   =   (0 + (QUEEN-1)  * 64 + i) * NET_H1_SIZE;
    IMAP[(W_KING << 8) + j]    =   (0 + (KING-1)   * 64 + i) * NET_H1_SIZE;

    IMAP[(B_PAWN << 8) + j]    = (384 + (PAWN-1)   * 64 + i) * NET_H1_SIZE;
    IMAP[(B_KNIGHT << 8) + j]  = (384 + (KNIGHT-1) * 64 + i) * NET_H1_SIZE;
    IMAP[(B_BISHOP << 8) + j]  = (384 + (BISHOP-1) * 64 + i) * NET_H1_SIZE;
    IMAP[(B_ROOK << 8) + j]    = (384 + (ROOK-1)   * 64 + i) * NET_H1_SIZE;
    IMAP[(B_QUEEN << 8) + j]   = (384 + (QUEEN-1)  * 64 + i) * NET_H1_SIZE;
    IMAP[(B_KING << 8) + j]    = (384 + (KING-1)   * 64 + i) * NET_H1_SIZE;

  }

  netLoad();

}

//}}}

//}}}
//{{{  board

const bdB = new Uint8Array(144);    // pieces
const bdZ = new Uint8Array(144);    // pointers to w|bList

let bdTurn   = 0;
let bdRights = 0;
let bdEp     = 0;

const wList = new Uint8Array(16);
const bList = new Uint8Array(16);

const wbList = [wList, bList];

const wCounts = new Uint8Array(7);
const bCounts = new Uint8Array(7);

let wCount = 0;
let bCount = 0;

let loHash = 0;
let hiHash = 0;

let repLo = 0;
let repHi = 0;

const repLoHash = new Int32Array(1024);
const repHiHash = new Int32Array(1024);

const ADJACENT = new Uint8Array(144);  // see initBoard()
const ALIGNED  = Array.from({length: 144}, () => new Int8Array(144));  // see initBoard()

//{{{  zobrist
//
// Populated by initBoard().
//

let loTurn = 0;
let hiTurn = 0;

const loObjPieces = new Int32Array(15 * 256);
const hiObjPieces = new Int32Array(15 * 256);

const loRights = new Int32Array(16);
const hiRights = new Int32Array(16);

const loEP = new Int32Array(144);
const hiEP = new Int32Array(144);

//}}}

//{{{  position

function position (bd, turn, rights, ep, moves) {  // @types bd:str turn:str rights:str ep:str moves:strarr

  for (let i=0; i < nodes.length; i++)
    initNode(nodes[i]);

  loHash = 0;
  hiHash = 0;

  //{{{  turn

  if (turn == 'w')
    bdTurn = WHITE;

  else {
    bdTurn = BLACK;
    loHash ^= loTurn;
    hiHash ^= hiTurn;
  }
  //}}}
  //{{{  rights

  bdRights = 0;

  for (let i=0; i < rights.length; i++) {

    var ch = rights.charAt(i);

    if (ch == 'K') bdRights |= WHITE_RIGHTS_KING;
    if (ch == 'Q') bdRights |= WHITE_RIGHTS_QUEEN;
    if (ch == 'k') bdRights |= BLACK_RIGHTS_KING;
    if (ch == 'q') bdRights |= BLACK_RIGHTS_QUEEN;
  }

  loHash ^= loRights[bdRights];
  hiHash ^= hiRights[bdRights];

  //}}}
  //{{{  board
  bdB.fill(EDGE);

  for (var i=0; i < B88.length; i++)
    bdB[B88[i]] = 0;

  bdZ.fill(NO_Z);

  wCounts.fill(0);
  bCounts.fill(0);

  wList.fill(EMPTY);
  bList.fill(EMPTY);

  wCount = 1;
  bCount = 1;

  let sq = 0;

  for (let j=0; j < bd.length; j++) {

    const ch  = bd.charAt(j);
    const chn = bd.charCodeAt(j) - 48;  // '1'-'8' -> 1-8, anything else is out of range

    while (bdB[sq] === EDGE)
      sq++;

    if (chn < 1 || chn > 8) {

      if (ch != '/') {

        const obj   = MAP[ch];
        const piece = obj & PIECE_MASK;
        const col   = obj & COLOR_MASK;

        bdB[sq] = obj;

        if (col === WHITE) {
          if (piece === KING) {
            wList[0] = sq;
            bdZ[sq] = 0;
            wCounts[KING]++;
          }
          else {
            wList[wCount] = sq;
            bdZ[sq] = wCount;
            wCounts[piece]++;
            wCount++;
          }
        }

        else {
          if (piece === KING) {
            bList[0] = sq;
            bdZ[sq] = 0;
            bCounts[KING]++;
          }
          else {
            bList[bCount] = sq;
            bdZ[sq] = bCount;
            bCounts[piece]++;
            bCount++;
          }
        }

        loHash ^= loObjPieces[(obj << 8) + sq];
        hiHash ^= hiObjPieces[(obj << 8) + sq];

        sq++;
      }
    }

    else {

      for (let k=0; k < chn; k++) {
        bdB[sq] = 0;
        sq++;
      }
    }

  }

  //}}}
  //{{{  ep
  if (ep.length === 2)
    bdEp = COORDS.indexOf(ep)
  else
    bdEp = 0;

  loHash ^= loEP[bdEp];
  hiHash ^= hiEP[bdEp];
  //}}}

  repLo = 0;
  repHi = 0;

  //{{{  play moves
  for (let i=0; i < moves.length; i++) {
    // play move

    const moveStr = moves[i];

    let move = 0;

    genMoves(rootNode, bdTurn);

    while ((move = getNextMove(rootNode)) !== 0) {

      const moveStr2 = formatMove(move);

      if (moveStr == moveStr2) {
        makeMoveA(rootNode, move);
        bdTurn ^= COLOR_MASK;
        break;
      }

    }

    if (repHi >= 640) {
      // long game: keep the last 128 plies so the rep stack cannot overflow. anything older
      // is either before an irreversible move or already a 50 move draw, so isDraw() is unaffected
      const keepFrom = Math.max(repLo, repHi - 128);
      for (let k=keepFrom; k < repHi; k++) {
        repLoHash[k-keepFrom] = repLoHash[k];
        repHiHash[k-keepFrom] = repHiHash[k];
      }
      repHi -= keepFrom;
      repLo  = Math.max(0, repLo - keepFrom);
    }

  }
  //}}}
  //{{{  compact lists
  const wList2 = new Uint8Array(16);
  const bList2 = new Uint8Array(16);

  let next = 0;

  for (let i=0; i < 16; i++) {
    const sq = wList[i];
    if (sq) {
      bdZ[sq] = next;
      wList2[next++] = sq;
    }
  }

  wList.set(wList2);

  next = 0;

  for (let i=0; i < 16; i++) {
    const sq = bList[i];
    if (sq) {
      bdZ[sq] = next;
      bList2[next++] = sq;
    }
  }

  bList.set(bList2);

  //}}}
  //{{{  update accumulators

  const a  = net_acc;
  const o1 = rootNode.acc1;
  const o2 = rootNode.acc2;

  a.set(net_h1_b, o1);
  a.set(net_h1_b, o2);

  for (let sq=0; sq < 64; sq++) {

    const fr    = B88[sq];
    const frObj = bdB[fr];

    if (frObj === 0)
      continue;

    const off1 = IMAP[(frObj << 8) + fr];

    for (let h=0; h < NET_H1_SIZE; h++) {
      const idx1 = off1 + h;
      a[o1 + h] += net_h1_w_flat[idx1];
      a[o2 + h] += net_h2_w_flat[idx1];
    }

  }

  rootNode.accDirty = 0;

  //}}}

  initNode(rootNode);
  objHistory.fill(BASE_HISSLIDE);

}

//}}}
//{{{  isAttacked

function isKingAttacked (byCol) {

  const list = wbList[(byCol ^ COLOUR_MASK) >>> 3];

  return isAttacked(list[0], byCol);

}

function isAttacked (to, byCol) {

  const b = bdB;

  let fr;

  // colour stuff

  if (byCol === WHITE) {

    if (b[to+13] === W_PAWN || b[to+11] === W_PAWN)
      return 1;

    var RQ = IS_WRQ;
    var BQ = IS_WBQ;
  }

  else {

    if (b[to-13] === B_PAWN || b[to-11] === B_PAWN)
      return 1;

    var RQ = IS_BRQ;
    var BQ = IS_BBQ;
  }

  const knight = KNIGHT | byCol;
  const king   = KING   | byCol;

  // knights

  if (b[to + -10] === knight) return 1;
  if (b[to + -23] === knight) return 1;
  if (b[to + -14] === knight) return 1;
  if (b[to + -25] === knight) return 1;
  if (b[to +  10] === knight) return 1;
  if (b[to +  23] === knight) return 1;
  if (b[to +  14] === knight) return 1;
  if (b[to +  25] === knight) return 1;

  // queen, bishop, rook

  fr = to + 1;  while (b[fr] === 0) fr += 1;  if (RQ[b[fr]] !== 0) return 1;
  fr = to - 1;  while (b[fr] === 0) fr -= 1;  if (RQ[b[fr]] !== 0) return 1;
  fr = to + 12; while (b[fr] === 0) fr += 12; if (RQ[b[fr]] !== 0) return 1;
  fr = to - 12; while (b[fr] === 0) fr -= 12; if (RQ[b[fr]] !== 0) return 1;
  fr = to + 11; while (b[fr] === 0) fr += 11; if (BQ[b[fr]] !== 0) return 1;
  fr = to - 11; while (b[fr] === 0) fr -= 11; if (BQ[b[fr]] !== 0) return 1;
  fr = to + 13; while (b[fr] === 0) fr += 13; if (BQ[b[fr]] !== 0) return 1;
  fr = to - 13; while (b[fr] === 0) fr -= 13; if (BQ[b[fr]] !== 0) return 1;

  return 0;

}

//}}}
//{{{  isDraw

function isDraw () {

  if (repHi - repLo >= 100)
    return 1;

  for (let i=repHi-5; i >= repLo; i -= 2) {

    if (repLoHash[i] === loHash && repHiHash[i] === hiHash)
      return 1;

  }

  const numPieces = wCount + bCount;

  if (numPieces === 2)
    return 1;

  const wNumBishops = wCounts[BISHOP];
  const wNumKnights = wCounts[KNIGHT];

  const bNumBishops = bCounts[BISHOP];
  const bNumKnights = bCounts[KNIGHT];

  if (numPieces === 3 && (wNumKnights !== 0 || wNumBishops !== 0 || bNumKnights !== 0 || bNumBishops !== 0))
    return 1;

  return 0;

}

//}}}
//{{{  formatFen

function formatFen (turn) {

  var fen = '';
  var n   = 0;

  for (var i=0; i < 8; i++) {
    for (var j=0; j < 8; j++) {
      var sq  = B88[i*8 + j]
      var obj = bdB[sq];
      if (obj === 0)
        n++;
      else {
        if (n) {
          fen += '' + n;
          n = 0;
        }
        fen += UMAP[obj];
      }
    }
    if (n) {
      fen += '' + n;
      n = 0;
    }
    if (i < 7)
      fen += '/';
  }

  if (turn === WHITE)
    fen += ' w';
  else
    fen += ' b';

  if (bdRights) {
    fen += ' ';
    if (bdRights & WHITE_RIGHTS_KING)
      fen += 'K';
    if (bdRights & WHITE_RIGHTS_QUEEN)
      fen += 'Q';
    if (bdRights & BLACK_RIGHTS_KING)
      fen += 'k';
    if (bdRights & BLACK_RIGHTS_QUEEN)
      fen += 'q';
  }
  else
    fen += ' -';

  if (bdEp)
    fen += ' ' + COORDS[bdEp];
  else
    fen += ' -';

  fen += ' 0 1';

  return fen;

}

//}}}
//{{{  flipFen
//
// flipFen is slow. Only use for init/test.
//

function flipFen (fen) {  // @types fen:str

  const parts = fen.split(' ');

  // board: reverse the rows and swap case

  const rows = parts[0].split('/');

  let board = '';

  for (let i=rows.length-1; i >= 0; i--) {

    const row = rows[i];

    for (let j=0; j < row.length; j++) {
      const c = row.charCodeAt(j);
      if (c >= 65 && c <= 90)
        board += String.fromCharCode(c + 32);
      else if (c >= 97 && c <= 122)
        board += String.fromCharCode(c - 32);
      else
        board += row.charAt(j);
    }

    if (i > 0)
      board += '/';
  }

  // colour

  const colour = parts[1] == 'w' ? 'b' : 'w';

  // castling

  let castling = '';

  for (let i=0; i < parts[2].length; i++) {
    const ch = parts[2].charAt(i);
    if (ch == 'K')
      castling += 'k';
    else if (ch == 'Q')
      castling += 'q';
    else if (ch == 'k')
      castling += 'K';
    else if (ch == 'q')
      castling += 'Q';
    else
      castling += ch;
  }

  // ep

  let ep = '-';

  if (parts[3] != '-')
    ep = parts[3].charAt(0) + (9 - parseInt(parts[3].charAt(1)));

  return board + ' ' + colour + ' ' + castling + ' ' + ep + ' ' + parts[4] + ' ' + parts[5];

}

//}}}
//{{{  makeMoveA

function makeMoveA (node, move) {

  const b = bdB;
  const z = bdZ;

  const fr      = (move & MOVE_FR_MASK   ) >>> MOVE_FR_BITS;
  const to      = (move & MOVE_TO_MASK   ) >>> MOVE_TO_BITS;
  const toObj   = (move & MOVE_TOOBJ_MASK) >>> MOVE_TOOBJ_BITS;
  const frObj   = (move & MOVE_FROBJ_MASK) >>> MOVE_FROBJ_BITS;
  const frPiece = frObj & PIECE_MASK;
  const frCol   = frObj & COLOR_MASK;

  const child = node.childNode;  // records the accumulator update, applied lazily by netEval()

  child.accDirty = 1;

  // slide piece

  b[fr] = 0;
  b[to] = frObj;

  node.frZ = z[fr];
  node.toZ = z[to];

  z[fr] = NO_Z;
  z[to] = node.frZ;

  loHash ^= loObjPieces[(frObj << 8) + fr];
  hiHash ^= hiObjPieces[(frObj << 8) + fr];

  loHash ^= loObjPieces[(frObj << 8) + to];
  hiHash ^= hiObjPieces[(frObj << 8) + to];

  wbList[frCol >>> 3][node.frZ] = to;

  // clear rights?

  if (bdRights !== 0) {

    loHash ^= loRights[bdRights];
    hiHash ^= hiRights[bdRights];

    bdRights &= MASK_RIGHTS[fr] & MASK_RIGHTS[to];

    loHash ^= loRights[bdRights];
    hiHash ^= hiRights[bdRights];

  }

  // capture?

  if (toObj !== 0) {

    const toPiece = toObj & PIECE_MASK;
    const toCol   = toObj & COLOR_MASK;

    loHash ^= loObjPieces[(toObj << 8) + to];
    hiHash ^= hiObjPieces[(toObj << 8) + to];

    if (toCol === WHITE) {

      wList[node.toZ] = EMPTY;

      wCounts[toPiece]--;
      wCount--;
    }

    else {

      bList[node.toZ] = EMPTY;

      bCounts[toPiece]--;
      bCount--;
    }

    child.ueType = UE_CAPTURE;
    child.ueArgs0 = frObj;
    child.ueArgs1 = fr;
    child.ueArgs2 = toObj;
    child.ueArgs3 = to;

  }

  else {

    child.ueType = UE_MOVE;
    child.ueArgs0 = frObj;
    child.ueArgs1 = fr;
    child.ueArgs2 = to;

  }

  // reset EP

  loHash ^= loEP[bdEp];
  hiHash ^= hiEP[bdEp];

  bdEp = 0;

  loHash ^= loEP[bdEp];
  hiHash ^= hiEP[bdEp];

  if ((move & MOVE_SPECIAL_MASK) !== 0) {
    // ikky stuff

    if (frCol === WHITE) {

      const ep = to + 12;

      if ((move & MOVE_EPMAKE_MASK) !== 0) {

        child.ueType = UE_MOVE;
        child.ueArgs0 = frObj;
        child.ueArgs1 = fr;
        child.ueArgs2 = to;

        loHash ^= loEP[bdEp];
        hiHash ^= hiEP[bdEp];

        bdEp = ep;

        loHash ^= loEP[bdEp];
        hiHash ^= hiEP[bdEp];
      }

      else if ((move & MOVE_EPTAKE_MASK) !== 0) {

        child.ueType = UE_EPCAPTURE;
        child.ueArgs0 = frObj;
        child.ueArgs1 = fr;
        child.ueArgs2 = to;
        child.ueArgs3 = B_PAWN;
        child.ueArgs4 = ep;

        b[ep]    = 0;
        node.epZ = z[ep];
        z[ep]    = NO_Z;

        bList[node.epZ] = EMPTY;

        loHash ^= loObjPieces[(B_PAWN << 8) + ep];
        hiHash ^= hiObjPieces[(B_PAWN << 8) + ep];

        bCounts[PAWN]--;
        bCount--;
      }

      else if ((move & MOVE_PROMOTE_MASK) !== 0) {

        const pro = ((move & MOVE_PROMAS_MASK) >>> MOVE_PROMAS_BITS) + 2;  //NBRQ
        b[to]     = WHITE | pro;

        child.ueType = UE_PROMOTE;
        child.ueArgs0 = W_PAWN;
        child.ueArgs1 = fr;
        child.ueArgs2 = to;
        child.ueArgs3 = toObj;
        child.ueArgs4 = pro|WHITE;

        loHash ^= loObjPieces[(W_PAWN << 8) + to];
        hiHash ^= hiObjPieces[(W_PAWN << 8) + to];
        loHash ^= loObjPieces[((WHITE|pro) << 8) + to];
        hiHash ^= hiObjPieces[((WHITE|pro) << 8) + to];

        wCounts[PAWN]--;
        wCounts[pro]++;

      }

      else if (move === MOVE_E1G1) {

        child.ueType = UE_CASTLE;
        child.ueArgs0 = W_KING;
        child.ueArgs1 = fr;
        child.ueArgs2 = to;
        child.ueArgs3 = W_ROOK;
        child.ueArgs4 = H1;
        child.ueArgs5 = F1;

        b[H1] = 0;
        b[F1] = W_ROOK;
        z[F1] = z[H1];
        z[H1] = NO_Z;

        wList[z[F1]] = F1;

        loHash ^= loObjPieces[(W_ROOK << 8) + H1];
        hiHash ^= hiObjPieces[(W_ROOK << 8) + H1];
        loHash ^= loObjPieces[(W_ROOK << 8) + F1];
        hiHash ^= hiObjPieces[(W_ROOK << 8) + F1];

      }

      else if (move === MOVE_E1C1) {

        child.ueType = UE_CASTLE;
        child.ueArgs0 = W_KING;
        child.ueArgs1 = fr;
        child.ueArgs2 = to;
        child.ueArgs3 = W_ROOK;
        child.ueArgs4 = A1;
        child.ueArgs5 = D1;

        b[A1] = 0;
        b[D1] = W_ROOK;
        z[D1] = z[A1];
        z[A1] = NO_Z;

        wList[z[D1]] = D1;

        loHash ^= loObjPieces[(W_ROOK << 8) + A1];
        hiHash ^= hiObjPieces[(W_ROOK << 8) + A1];
        loHash ^= loObjPieces[(W_ROOK << 8) + D1];
        hiHash ^= hiObjPieces[(W_ROOK << 8) + D1];

      }
    }

    else {

      const ep = to - 12;

      if ((move & MOVE_EPMAKE_MASK) !== 0) {

        child.ueType = UE_MOVE;
        child.ueArgs0 = frObj;
        child.ueArgs1 = fr;
        child.ueArgs2 = to;

        loHash ^= loEP[bdEp];
        hiHash ^= hiEP[bdEp];

        bdEp = ep;

        loHash ^= loEP[bdEp];
        hiHash ^= hiEP[bdEp];
      }

      else if ((move & MOVE_EPTAKE_MASK) !== 0) {

        child.ueType = UE_EPCAPTURE;
        child.ueArgs0 = frObj;
        child.ueArgs1 = fr;
        child.ueArgs2 = to;
        child.ueArgs3 = W_PAWN;
        child.ueArgs4 = ep;

        b[ep]    = 0;
        node.epZ = z[ep];
        z[ep]    = NO_Z;

        wList[node.epZ] = EMPTY;

        loHash ^= loObjPieces[(W_PAWN << 8) + ep];
        hiHash ^= hiObjPieces[(W_PAWN << 8) + ep];

        wCounts[PAWN]--;
        wCount--;
      }

      else if ((move & MOVE_PROMOTE_MASK) !== 0) {

        const pro = ((move & MOVE_PROMAS_MASK) >>> MOVE_PROMAS_BITS) + 2;  //NBRQ
        b[to]     = BLACK | pro;

        child.ueType = UE_PROMOTE;
        child.ueArgs0 = B_PAWN;
        child.ueArgs1 = fr;
        child.ueArgs2 = to;
        child.ueArgs3 = toObj;
        child.ueArgs4 = pro|BLACK;

        loHash ^= loObjPieces[(B_PAWN << 8) + to];
        hiHash ^= hiObjPieces[(B_PAWN << 8) + to];
        loHash ^= loObjPieces[((pro|BLACK) << 8) + to];
        hiHash ^= hiObjPieces[((pro|BLACK) << 8) + to];

        bCounts[PAWN]--;
        bCounts[pro]++;

      }

      else if (move === MOVE_E8G8) {

        child.ueType = UE_CASTLE;
        child.ueArgs0 = B_KING;
        child.ueArgs1 = fr;
        child.ueArgs2 = to;
        child.ueArgs3 = B_ROOK;
        child.ueArgs4 = H8;
        child.ueArgs5 = F8;

        b[H8] = 0;
        b[F8] = B_ROOK;
        z[F8] = z[H8];
        z[H8] = NO_Z;

        bList[z[F8]] = F8;

        loHash ^= loObjPieces[(B_ROOK << 8) + H8];
        hiHash ^= hiObjPieces[(B_ROOK << 8) + H8];
        loHash ^= loObjPieces[(B_ROOK << 8) + F8];
        hiHash ^= hiObjPieces[(B_ROOK << 8) + F8];

      }

      else if (move === MOVE_E8C8) {

        child.ueType = UE_CASTLE;
        child.ueArgs0 = B_KING;
        child.ueArgs1 = fr;
        child.ueArgs2 = to;
        child.ueArgs3 = B_ROOK;
        child.ueArgs4 = A8;
        child.ueArgs5 = D8;

        b[A8] = 0;
        b[D8] = B_ROOK;
        z[D8] = z[A8];
        z[A8] = NO_Z;

        bList[z[D8]] = D8;

        loHash ^= loObjPieces[(B_ROOK << 8) + A8];
        hiHash ^= hiObjPieces[(B_ROOK << 8) + A8];
        loHash ^= loObjPieces[(B_ROOK << 8) + D8];
        hiHash ^= hiObjPieces[(B_ROOK << 8) + D8];

      }

    }

  }

  // flip turn in hash

  loHash ^= loTurn;
  hiHash ^= hiTurn;

  // push rep hash
  //
  // Repetitions are cancelled by pawn moves, castling, captures, EP
  // and promotions; i.e. moves that are not reversible.  The nearest
  // repetition is 5 indexes back from the current one and then that
  // and every other one entry is a possible rep.  Can also check for
  // 50 move rule by testing hi-lo >= 100 - it's not perfect because of
  // the pawn move reset but it's a type 2 error, so safe.
  //

  repLoHash[repHi] = loHash;
  repHiHash[repHi] = hiHash;

  repHi++;

  if ((move & (MOVE_SPECIAL_MASK | MOVE_TOOBJ_MASK)) || frPiece === PAWN)
    repLo = repHi;

}

//}}}
//{{{  unmakeMove

function unmakeMove (node, move) {

  const b = bdB;
  const z = bdZ;

  const fr    = (move & MOVE_FR_MASK)    >>> MOVE_FR_BITS;
  const to    = (move & MOVE_TO_MASK)    >>> MOVE_TO_BITS;
  const toObj = (move & MOVE_TOOBJ_MASK) >>> MOVE_TOOBJ_BITS;
  const frObj = (move & MOVE_FROBJ_MASK) >>> MOVE_FROBJ_BITS;
  const frCol = frObj & COLOR_MASK;

  b[fr] = frObj;
  b[to] = toObj;

  z[fr] = node.frZ;
  z[to] = node.toZ;

  wbList[frCol >>> 3][node.frZ] = fr;

  // capture?

  if (toObj !== 0) {

    const toPiece = toObj & PIECE_MASK;
    const toCol   = toObj & COLOR_MASK;

    if (toCol === WHITE) {

      wList[node.toZ] = to;

      wCounts[toPiece]++;
      wCount++;
    }

    else {

      bList[node.toZ] = to;

      bCounts[toPiece]++;
      bCount++;
    }

  }

  if ((move & MOVE_SPECIAL_MASK) !== 0) {
    // ikky stuff

    if ((frObj & COLOR_MASK) === WHITE) {

      const ep = to + 12;

      if (move & MOVE_EPTAKE_MASK) {

        b[ep] = B_PAWN;
        z[ep] = node.epZ;

        bList[node.epZ] = ep;

        bCounts[PAWN]++;
        bCount++;

      }

      else if (move & MOVE_PROMOTE_MASK) {

        const pro = ((move & MOVE_PROMAS_MASK) >>> MOVE_PROMAS_BITS) + 2;  //NBRQ

        wCounts[PAWN]++;
        wCounts[pro]--;

      }

      else if (move === MOVE_E1G1) {

        b[H1] = W_ROOK;
        b[F1] = 0;
        z[H1] = z[F1];
        z[F1] = NO_Z;

        wList[z[H1]] = H1;
      }

      else if (move === MOVE_E1C1) {

        b[A1] = W_ROOK;
        b[D1] = 0;
        z[A1] = z[D1];
        z[D1] = NO_Z;

        wList[z[A1]] = A1;
      }
    }

    else {

      const ep = to - 12;

      if (move & MOVE_EPTAKE_MASK) {

        b[ep] = W_PAWN;
        z[ep] = node.epZ;

        wList[node.epZ] = ep;

        wCounts[PAWN]++;
        wCount++;
      }

      else if (move & MOVE_PROMOTE_MASK) {

        const pro = ((move & MOVE_PROMAS_MASK) >>> MOVE_PROMAS_BITS) + 2;  //NBRQ

        bCounts[PAWN]++;
        bCounts[pro]--;

      }

      else if (move === MOVE_E8G8) {

        b[H8] = B_ROOK;
        b[F8] = 0;
        z[H8] = z[F8];
        z[F8] = NO_Z;

        bList[z[H8]] = H8;
      }

      else if (move === MOVE_E8C8) {

        b[A8] = B_ROOK;
        b[D8] = 0;
        z[A8] = z[D8];
        z[D8] = NO_Z;

        bList[z[A8]] = A8;
      }
    }

  }

}

//}}}
//{{{  boardCheck (debug)

function boardCheck (node, turn) {

  const a1 = new Int32Array(NET_H1_SIZE);
  const a2 = new Int32Array(NET_H1_SIZE);

  if (node.accDirty !== 0)
    netRefresh(node);

  // hash

  var loH = 0;
  var hiH = 0;

  if (turn) {
    loH ^= loTurn;
    hiH ^= hiTurn;
  }

  loH ^= loRights[bdRights];
  hiH ^= hiRights[bdRights];

  loH ^= loEP[bdEp];
  hiH ^= hiEP[bdEp];

  for (var sq=0; sq<144; sq++) {

    var obj = bdB[sq];

    if (obj === 0 || obj === EDGE)
      continue;

    var piece = obj & PIECE_MASK;
    var col   = obj & COLOR_MASK;

    loH ^= loObjPieces[(obj << 8) + sq];
    hiH ^= hiObjPieces[(obj << 8) + sq];

  }

  if (loH !== loHash)
    console.log('*************** LO',loH,loHash);

  if (hiH !== hiHash)
    console.log('*************** HI',hiH,hiHash);

  // accumulators

  a1.set(net_h1_b);
  a2.set(net_h1_b);

  for (let sq=0; sq < 64; sq++) {

    const fr    = B88[sq];
    const frObj = bdB[fr];

    if (frObj === 0)
      continue;

    const off1 = IMAP[(frObj << 8) + fr];

    for (let h=0; h < NET_H1_SIZE; h++) {
      const idx1 = off1 + h;
      a1[h] += net_h1_w_flat[idx1];
      a2[h] += net_h2_w_flat[idx1];
    }

  }

  for (let i=0; i < NET_H1_SIZE; i++) {
    if (a1[i] !== net_acc[node.acc1 + i])
      console.log('****** A1', i, a1[i], net_acc[node.acc1 + i]);
    if (a2[i] !== net_acc[node.acc2 + i])
      console.log('****** A2', i, a2[i], net_acc[node.acc2 + i]);
  }

}

//}}}

//{{{  initBoard

function initBoard () {

  // zobrist keys

  loTurn = twisterRand();
  hiTurn = twisterRand();

  for (let i=0; i < 15 * 256; i++) {
    loObjPieces[i] = twisterRand();
    hiObjPieces[i] = twisterRand();
  }

  for (let i=0; i < 16; i++) {
    loRights[i] = twisterRand();
    hiRights[i] = twisterRand();
  }

  for (let i=0; i < 144; i++) {
    loEP[i] = twisterRand();
    hiEP[i] = twisterRand();
  }

  // ADJACENT

  ADJACENT[1]  = 1;
  ADJACENT[11] = 1;
  ADJACENT[12] = 1;
  ADJACENT[13] = 1;

  // ALIGNED

  for (var i=0; i < 144; i++) {
    ALIGNED[i].fill(EDGE);
    for (let j=0; j < 64; j++) {
      ALIGNED[i][B88[j]] = 0;
    }
  }

  for (let i=0; i < 64; i++) {

    const to = B88[i];
    const a  = ALIGNED[to];

    let dir = 1;
    let from = to + dir;
    while (a[from] !== EDGE) {
      a[from] = dir;
      from += dir;
    }

    dir = -1;
    from = to + dir;
    while (a[from] !== EDGE) {
      a[from] = dir;
      from += dir;
    }

    dir = 12;
    from = to + dir;
    while (a[from] !== EDGE) {
      a[from] = dir;
      from += dir;
    }

    dir = -12;
    from = to + dir;
    while (a[from] !== EDGE) {
      a[from] = dir;
      from += dir;
    }

    dir = 13;
    from = to + dir;
    while (a[from] !== EDGE) {
      a[from] = dir;
      from += dir;
    }

    dir = -13;
    from = to + dir;
    while (a[from] !== EDGE) {
      a[from] = dir;
      from += dir;
    }

    dir = 11;
    from = to + dir;
    while (a[from] !== EDGE) {
      a[from] = dir;
      from += dir;
    }

    dir = -11;
    from = to + dir;
    while (a[from] !== EDGE) {
      a[from] = dir;
      from += dir;
    }

  }

}

//}}}

//}}}
//{{{  nodes

const nodes = Array(MAX_PLY);

//{{{  nodeStruct

function nodeStruct () {

  this.ply             = 0;
  this.childNode       = null;
  this.parentNode      = null;
  this.grandparentNode = null;

  this.moves  = new Uint32Array(MAX_MOVES);
  this.ranks  = new Uint32Array(MAX_MOVES);
  this.moves2 = new Uint32Array(MAX_MOVES);
  this.ranks2 = new Uint32Array(MAX_MOVES);

  this.killer1     = 0;
  this.killer2     = 0;
  this.mateKiller  = 0;
  this.stage       = 0;
  this.numMoves    = 0;
  this.numMoves2   = 0;
  this.next        = 0;
  this.hashMove    = 0;
  this.hashEval    = 0;
  this.base        = 0;
  this.inCheck     = 0;
  this.ev          = 0;

  this.rights = 0;
  this.ep     = 0;
  this.repLo  = 0;
  this.repHi  = 0;
  this.loHash = 0;
  this.hiHash = 0;

  this.acc1     = 0;  // offsets of this node's accumulators in net_acc, see initNodes() and the net fold
  this.acc2     = 0;
  this.accDirty = 0;
  this.ueType   = 0;
  this.ueArgs0  = 0;
  this.ueArgs1  = 0;
  this.ueArgs2  = 0;
  this.ueArgs3  = 0;
  this.ueArgs4  = 0;
  this.ueArgs5  = 0;

  this.toZ = 0;
  this.frZ = 0;
  this.epZ = 0;

  this.pv    = new Uint32Array(MAX_MOVES);
  this.pvLen = 0;

}

//}}}
//{{{  initNode

function initNode (node) {

  node.killer1    = 0;
  node.killer2    = 0;
  node.mateKiller = 0;
  node.numMoves   = 0;
  node.next       = 0;
  node.hashMove   = 0;
  node.base       = 0;
  node.inCheck    = 0;

  node.toZ = 0;
  node.frZ = 0;
  node.epZ = 0;

}

//}}}
//{{{  cache

function cache (node) {

  node.rights = bdRights;
  node.ep     = bdEp;
  node.repLo  = repLo;
  node.repHi  = repHi;
  node.loHash = loHash;
  node.hiHash = hiHash;

}

//}}}
//{{{  uncacheA

function uncacheA (node) {

  bdRights = node.rights;
  bdEp     = node.ep;
  repLo    = node.repLo;
  repHi    = node.repHi;
  loHash   = node.loHash;
  hiHash   = node.hiHash;

}

//}}}

let rootNode = null;

//{{{  initNodes

function initNodes () {

  for (let i=0; i < nodes.length; i++) {
    nodes[i] = new nodeStruct();
    seal(nodes[i]);
    nodes[i].ply  = i;
    nodes[i].acc1 = i * 2 * NET_H1_SIZE;
    nodes[i].acc2 = i * 2 * NET_H1_SIZE + NET_H1_SIZE;
  }

  for (let i=0; i < nodes.length-1; i++)
    nodes[i].childNode = nodes[i+1];

  for (let i=1; i < nodes.length; i++)
    nodes[i].parentNode = nodes[i-1];

  for (let i=2; i < nodes.length; i++)
    nodes[i].grandparentNode = nodes[i-2];

  rootNode = nodes[0];

}

//}}}
//}}}
//{{{  tt

let ttDefault = 16;  // mb
let ttSize    = 1;
let ttMask    = 0;

let ttLo    = new Int32Array(ttSize);
let ttHi    = new Int32Array(ttSize);
let ttType  = new Uint8Array(ttSize);
let ttDepth = new Int8Array(ttSize);
let ttMove  = new Uint32Array(ttSize);
let ttEval  = new Int16Array(ttSize);
let ttScore = new Int16Array(ttSize);

const ttWidth = 18;

let ttHashUsed = 0;

//{{{  ttResize

function ttResize(N_MB) {

  const bytesPerEntry  = ttWidth;
  const requestedBytes = N_MB * 1024 * 1024;
  const entriesNeeded  = requestedBytes / bytesPerEntry;
  const pow2           = Math.ceil(Math.log2(entriesNeeded));

  ttSize = 1 << pow2;
  ttMask = ttSize - 1;

  ttLo    = new Int32Array(ttSize);
  ttHi    = new Int32Array(ttSize);
  ttType  = new Uint8Array(ttSize);
  ttDepth = new Int8Array(ttSize);
  ttMove  = new Uint32Array(ttSize);
  ttEval  = new Int16Array(ttSize);
  ttScore = new Int16Array(ttSize);

  const sm   = silentMode;
  silentMode = 0;

  uciSend('info string tt bits', pow2, 'entries', ttSize, 'bytes', ttWidth * ttSize);

  silentMode = sm;

}

//}}}

//{{{  ttPut

function ttPut (type, depth, score, move, ply, alpha, beta, ev) {

  const idx = loHash & ttMask;

  if (depth === 0 && ttType[idx] !== TT_EMPTY && ttDepth[idx] > 0)
    return;

  if (ttType[idx] === TT_EMPTY)
    ttHashUsed++;

  if (score <= -MINMATE && score >= -MATE)
    score -= ply;

  else if (score >= MINMATE && score <= MATE)
    score += ply;

  ttLo[idx]    = loHash;
  ttHi[idx]    = hiHash;
  ttType[idx]  = type;
  ttDepth[idx] = depth;
  ttScore[idx] = score;
  ttEval[idx]  = ev;

  if (move !== 0)
    ttMove[idx] = move & MOVE_CLEAN_MASK;

}

//}}}
//{{{  ttGet

function ttGet (node, depth, alpha, beta) {

  const idx   = loHash & ttMask;
  const type  = ttType[idx];

  node.hashMove = 0;
  node.hashEval = INF;

  if (type === TT_EMPTY)
    return TTSCORE_UNKNOWN;

  const lo = ttLo[idx];
  const hi = ttHi[idx];

  if (lo !== loHash || hi !== hiHash)
    return TTSCORE_UNKNOWN;

  //
  // Set the hash move before the depth check
  // so that iterative deepening works.
  //

  if (ttValidate(ttMove[idx]) !== 0)
    node.hashMove = ttMove[idx];

  node.hashEval = ttEval[idx];

  if (ttDepth[idx] < depth)
    return TTSCORE_UNKNOWN;

  var score = ttScore[idx];

  if (score <= -MINMATE && score >= -MATE)
    score += node.ply;

  else if (score >= MINMATE && score <= MATE)
    score -= node.ply;

  if (type === TT_EXACT)
    return score;

  if (type === TT_ALPHA && score <= alpha)
    return score;

  if (type === TT_BETA && score >= beta)
    return score;

  return TTSCORE_UNKNOWN;

}

//}}}
//{{{  ttUpdateEval

function ttUpdateEval (ev) {

  const idx = loHash & ttMask;

  if (ttType[idx] !== TT_EMPTY && ttLo[idx] === loHash && ttHi[idx] === hiHash)
    ttEval[idx] = ev;

}

//}}}
//{{{  ttInit

function ttInit () {

  ttType.fill(TT_EMPTY);
  ttMove.fill(0);

  ttHashUsed = 0;

}

//}}}
//{{{  ttValidate

function ttValidate (move) {

  const b = bdB;

  const fr    = (move & MOVE_FR_MASK   ) >>> MOVE_FR_BITS;
  const frObj = (move & MOVE_FROBJ_MASK) >>> MOVE_FROBJ_BITS;

  if (b[fr] !== frObj)
    return 0;

  const to    = (move & MOVE_TO_MASK   ) >>> MOVE_TO_BITS;
  const toObj = (move & MOVE_TOOBJ_MASK) >>> MOVE_TOOBJ_BITS;

  if (b[to] !== toObj)
    return 0;

  return 1;

}

//}}}
//{{{  newGame

function newGame() {

  if (ttSize == 1)
    ttResize(ttDefault);

  ttInit();

}

//}}}

//}}}
//{{{  moves

//{{{  formatMove

function formatMove (move) {

  let moveStr = 'NULL';

  if (move !== 0) {

    const fr = (move & MOVE_FR_MASK) >>> MOVE_FR_BITS;
    const to = (move & MOVE_TO_MASK) >>> MOVE_TO_BITS;

    moveStr = COORDS[fr] + COORDS[to];

    if ((move & MOVE_PROMOTE_MASK) !== 0)
      moveStr = moveStr + PROMOTES[(move & MOVE_PROMAS_MASK) >>> MOVE_PROMAS_BITS];

  }

  return moveStr;

}

//}}}
//{{{  genMoves
function genMoves (node, turn) {

  node.stage     = 0;
  node.numMoves  = 0;
  node.numMoves2 = 0;
  node.next      = 0;

  const b = bdB;
  const inCheck = node.inCheck;

  // colour based stuff

  if (turn === WHITE) {

    var offsetOrth  = -12;
    var offsetDiag1 = -13;
    var offsetDiag2 = -11;
    var homeRank    = 2;
    var promoteRank = 7;
    var rights      = bdRights & WHITE_RIGHTS;
    var pList       = wList;
    var theirKingSq = bList[0];
    var pCount      = wCount;
    var CAPTURE     = IS_BNK;
    var aligned     = ALIGNED[wList[0]];

    if (inCheck === 0 && rights !== 0) {

      if (((rights & WHITE_RIGHTS_KING) !== 0) && b[F1] === 0 && b[G1] === 0 && b[SQG2] !== B_KING && b[SQH2] !== B_KING && isAttacked(F1,BLACK) === 0)
        addCastle(node, MOVE_E1G1);

      if (((rights & WHITE_RIGHTS_QUEEN) !== 0) && b[B1] === 0 && b[C1] === 0 && b[D1] === 0 && b[SQB2] !== B_KING && b[SQC2] !== B_KING && isAttacked(D1,BLACK) === 0)
        addCastle(node, MOVE_E1C1);
    }

  }

  else {

    var offsetOrth  = 12;
    var offsetDiag1 = 13;
    var offsetDiag2 = 11;
    var homeRank    = 7;
    var promoteRank = 2;
    var rights      = bdRights & BLACK_RIGHTS;
    var pList       = bList;
    var theirKingSq = wList[0];
    var pCount      = bCount;
    var CAPTURE     = IS_WNK;
    var aligned     = ALIGNED[bList[0]];

    if (inCheck === 0 && rights !== 0) {

      if (((rights & BLACK_RIGHTS_KING) !== 0) && b[F8] === 0 && b[G8] === 0 && b[SQG7] !== W_KING && b[SQH7] !== W_KING && isAttacked(F8,WHITE) === 0)
        addCastle(node, MOVE_E8G8);

      if (((rights & BLACK_RIGHTS_QUEEN) !== 0) && b[B8] === 0 && b[C8] === 0 && b[D8] === 0 && b[SQB7] !== W_KING && b[SQC7] !== W_KING && isAttacked(D8,WHITE) === 0)
        addCastle(node, MOVE_E8C8);
    }

  }

  let next   = 0;
  let count  = 0;
  let to     = 0;
  let toObj  = 0;
  let myMove = 0;

  while (count < pCount) {

    const fr = pList[next];
    if (fr === 0) {
      next++;
      continue;
    }

    const frObj     = b[fr];
    const frPiece   = frObj & PIECE_MASK;
    const frMove    = (frObj << MOVE_FROBJ_BITS) | (fr << MOVE_FR_BITS);
    const frRank    = RANK[fr];
    const legalMask = inCheck === 0 && aligned[fr] === 0 ? MOVE_LEGAL_MASK : 0;

    switch (frPiece) {
      case 1: {
        // P

        // orth

        to    = fr + offsetOrth;
        toObj = b[to];

        if (toObj === 0) {

          if (frRank === promoteRank)
            addPromotion(node, frMove | to | legalMask);

          else {
            addSlide(node, frMove | to | legalMask);

            if (frRank === homeRank) {

              to += offsetOrth;
              if (b[to] === 0)
                addSlide(node, frMove | to | MOVE_EPMAKE_MASK | legalMask);
            }
          }

        }

        // diag1

        to    = fr + offsetDiag1;
        toObj = b[to];

        if (CAPTURE[toObj] !== 0) {

          if (frRank === promoteRank)
            addPromotion(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to | legalMask);
          else
            addCapture(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to | legalMask);
        }

        else if (toObj === 0 && to === bdEp)
          addEPTake(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to | MOVE_EPTAKE_MASK);

        // diag2

        to    = fr + offsetDiag2;
        toObj = b[to];

        if (CAPTURE[toObj] !== 0) {

          if (frRank === promoteRank)
            addPromotion(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to | legalMask);
          else
            addCapture(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to | legalMask);
        }

        else if (toObj === 0 && to === bdEp)
          addEPTake(node, frMove | to | MOVE_EPTAKE_MASK);

        break;

      }
      case 2: {
        // N

        myMove = frMove | legalMask;

        to = fr + 25;
        if ((toObj = b[to]) === 0)
          addSlide(node, myMove | to);
        else if (CAPTURE[toObj] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 25;
        if ((toObj = b[to]) === 0)
          addSlide(node, myMove | to);
        else if (CAPTURE[toObj] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr + 23;
        if ((toObj = b[to]) === 0)
          addSlide(node, myMove | to);
        else if (CAPTURE[toObj] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 23;
        if ((toObj = b[to]) === 0)
          addSlide(node, myMove | to);
        else if (CAPTURE[toObj] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr + 14;
        if ((toObj = b[to]) === 0)
          addSlide(node, myMove | to);
        else if (CAPTURE[toObj] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 14;
        if ((toObj = b[to]) === 0)
          addSlide(node, myMove | to);
        else if (CAPTURE[toObj] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr + 10;
        if ((toObj = b[to]) === 0)
          addSlide(node, myMove | to);
        else if (CAPTURE[toObj] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 10;
        if ((toObj = b[to]) === 0)
          addSlide(node, myMove | to);
        else if (CAPTURE[toObj] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        break;

      }
      case 3: {
        // B

        myMove = frMove | legalMask;

        to = fr + 11;
        while (b[to] === 0)
          addSlide(node, myMove | to), to += 11;
        if (CAPTURE[toObj = b[to]] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 11;
        while (b[to] === 0)
          addSlide(node, myMove | to), to -= 11;
        if (CAPTURE[toObj = b[to]] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr + 13;
        while (b[to] === 0)
          addSlide(node, myMove | to), to += 13;
        if (CAPTURE[toObj = b[to]] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 13;
        while (b[to] === 0)
          addSlide(node, myMove | to), to -= 13;
        if (CAPTURE[toObj = b[to]] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        break;

      }
      case 4: {
        // R

        myMove = frMove | legalMask;

        to = fr + 1;
        while (b[to] === 0)
          addSlide(node, myMove | to), to += 1;
        if (CAPTURE[toObj = b[to]] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 1;
        while (b[to] === 0)
          addSlide(node, myMove | to), to -= 1;
        if (CAPTURE[toObj = b[to]] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr + 12;
        while (b[to] === 0)
          addSlide(node, myMove | to), to += 12;
        if (CAPTURE[toObj = b[to]] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 12;
        while (b[to] === 0)
          addSlide(node, myMove | to), to -= 12;
        if (CAPTURE[toObj = b[to]] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        break;

      }
      case 5: {
        // B

        myMove = frMove | legalMask;

        to = fr + 11;
        while (b[to] === 0)
          addSlide(node, myMove | to), to += 11;
        if (CAPTURE[toObj = b[to]] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 11;
        while (b[to] === 0)
          addSlide(node, myMove | to), to -= 11;
        if (CAPTURE[toObj = b[to]] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr + 13;
        while (b[to] === 0)
          addSlide(node, myMove | to), to += 13;
        if (CAPTURE[toObj = b[to]] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 13;
        while (b[to] === 0)
          addSlide(node, myMove | to), to -= 13;
        if (CAPTURE[toObj = b[to]] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        // R

        myMove = frMove | legalMask;

        to = fr + 1;
        while (b[to] === 0)
          addSlide(node, myMove | to), to += 1;
        if (CAPTURE[toObj = b[to]] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 1;
        while (b[to] === 0)
          addSlide(node, myMove | to), to -= 1;
        if (CAPTURE[toObj = b[to]] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr + 12;
        while (b[to] === 0)
          addSlide(node, myMove | to), to += 12;
        if (CAPTURE[toObj = b[to]] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 12;
        while (b[to] === 0)
          addSlide(node, myMove | to), to -= 12;
        if (CAPTURE[toObj = b[to]] !== 0)
          addCapture(node, myMove | (toObj << MOVE_TOOBJ_BITS) | to);

        break;

      }
      case 6: {
        // K

        to = fr + 11;
        if (ADJACENT[Math.abs(to-theirKingSq)] === 0) {
          if ((toObj = b[to]) === 0)
            addSlide(node, frMove | to);
          else if (CAPTURE[toObj] !== 0)
            addCapture(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);
        }

        to = fr - 11;
        if (ADJACENT[Math.abs(to-theirKingSq)] === 0) {
          if ((toObj = b[to]) === 0)
            addSlide(node, frMove | to);
          else if (CAPTURE[toObj] !== 0)
            addCapture(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);
        }

        to = fr + 13;
        if (ADJACENT[Math.abs(to-theirKingSq)] === 0) {
          if ((toObj = b[to]) === 0)
            addSlide(node, frMove | to);
          else if (CAPTURE[toObj] !== 0)
            addCapture(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);
        }

        to = fr - 13;
        if (ADJACENT[Math.abs(to-theirKingSq)] === 0) {
          if ((toObj = b[to]) === 0)
            addSlide(node, frMove | to);
          else if (CAPTURE[toObj] !== 0)
            addCapture(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);
        }

        to = fr + 1;
        if (ADJACENT[Math.abs(to-theirKingSq)] === 0) {
          if ((toObj = b[to]) === 0)
            addSlide(node, frMove | to);
          else if (CAPTURE[toObj] !== 0)
            addCapture(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);
        }

        to = fr - 1;
        if (ADJACENT[Math.abs(to-theirKingSq)] === 0) {
          if ((toObj = b[to]) === 0)
            addSlide(node, frMove | to);
          else if (CAPTURE[toObj] !== 0)
            addCapture(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);
        }

        to = fr + 12;
        if (ADJACENT[Math.abs(to-theirKingSq)] === 0) {
          if ((toObj = b[to]) === 0)
            addSlide(node, frMove | to);
          else if (CAPTURE[toObj] !== 0)
            addCapture(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);
        }

        to = fr - 12;
        if (ADJACENT[Math.abs(to-theirKingSq)] === 0) {
          if ((toObj = b[to]) === 0)
            addSlide(node, frMove | to);
          else if (CAPTURE[toObj] !== 0)
            addCapture(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);
        }

        break;

      }
    }

    next++;
    count++

  }
}

//}}}
//{{{  genQMoves
function genQMoves (node, turn) {

  node.stage     = 0;
  node.numMoves  = 0;
  node.numMoves2 = 0;
  node.next      = 0;

  const b = bdB;

  // colour based stuff

  if (turn === WHITE) {

    var offsetOrth  = -12;
    var offsetDiag1 = -13;
    var offsetDiag2 = -11;
    var promoteRank = 7;
    var pList       = wList;
    var theirKingSq = bList[0];
    var pCount      = wCount;
    var CAPTURE     = IS_BNK;

  }

  else {

    var offsetOrth  = 12;
    var offsetDiag1 = 13;
    var offsetDiag2 = 11;
    var promoteRank = 2;
    var pList       = bList;
    var theirKingSq = wList[0];
    var pCount      = bCount;
    var CAPTURE     = IS_WNK;

  }

  let next  = 0;
  let count = 0;
  let to    = 0;
  let toObj = 0;

  while (count < pCount) {

    const fr = pList[next];
    if (fr === 0) {
      next++;
      continue;
    }

    const frObj   = b[fr];
    const frPiece = frObj & PIECE_MASK;
    const frMove  = (frObj << MOVE_FROBJ_BITS) | (fr << MOVE_FR_BITS);
    const frRank  = RANK[fr];

    switch (frPiece) {
      case 1: {
        // P

        // orth

        to    = fr + offsetOrth;
        toObj = b[to];

        if (toObj === 0) {

          if (frRank === promoteRank)
            addQPromotion(node, MOVE_PROMOTE_MASK | frMove | to);

        }

        // diag1

        to    = fr + offsetDiag1;
        toObj = b[to];

        if (CAPTURE[toObj] !== 0) {

          if (frRank === promoteRank)
            addQPromotion(node, MOVE_PROMOTE_MASK | frMove | (toObj << MOVE_TOOBJ_BITS) | to);
          else
            addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);
        }

        else if (toObj === 0 && to === bdEp)
          addQMove(node, MOVE_EPTAKE_MASK | frMove | to);

        // diag2

        to    = fr + offsetDiag2;
        toObj = b[to];

        if (CAPTURE[toObj] !== 0) {

          if (frRank === promoteRank)
            addQPromotion(node, MOVE_PROMOTE_MASK | frMove | (toObj << MOVE_TOOBJ_BITS) | to);
          else
            addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);
        }

        else if (toObj === 0 && to === bdEp)
          addQMove(node, MOVE_EPTAKE_MASK | frMove | to);

        break;

      }
      case 2: {
        // N

        to = fr + 25;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 25;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr + 23;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 23;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr + 14;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 14;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr + 10;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 10;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        break;

      }
      case 3: {
        // B

        to = fr + 11;
        while (b[to] === 0)
          to += 11;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 11;
        while (b[to] === 0)
          to -= 11;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr + 13;
        while (b[to] === 0)
          to += 13;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 13;
        while (b[to] === 0)
          to -= 13;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        break;

      }
      case 4: {
        // R

        to = fr + 1;
        while (b[to] === 0)
          to += 1;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 1;
        while (b[to] === 0)
          to -= 1;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr + 12;
        while (b[to] === 0)
          to += 12;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 12;
        while (b[to] === 0)
          to -= 12;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        break;

      }
      case 5: {
        // B

        to = fr + 11;
        while (b[to] === 0)
          to += 11;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 11;
        while (b[to] === 0)
          to -= 11;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr + 13;
        while (b[to] === 0)
          to += 13;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 13;
        while (b[to] === 0)
          to -= 13;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        // R

        to = fr + 1;
        while (b[to] === 0)
          to += 1;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 1;
        while (b[to] === 0)
          to -= 1;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr + 12;
        while (b[to] === 0)
          to += 12;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 12;
        while (b[to] === 0)
          to -= 12;
        if (CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        break;

      }
      case 6: {
        // K

        to = fr + 11;
        if (ADJACENT[Math.abs(to-theirKingSq)] === 0 && CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 11;
        if (ADJACENT[Math.abs(to-theirKingSq)] === 0 && CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr + 13;
        if (ADJACENT[Math.abs(to-theirKingSq)] === 0 && CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 13;
        if (ADJACENT[Math.abs(to-theirKingSq)] === 0 && CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr + 1;
        if (ADJACENT[Math.abs(to-theirKingSq)] === 0 && CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 1;
        if (ADJACENT[Math.abs(to-theirKingSq)] === 0 && CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr + 12;
        if (ADJACENT[Math.abs(to-theirKingSq)] === 0 && CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        to = fr - 12;
        if (ADJACENT[Math.abs(to-theirKingSq)] === 0 && CAPTURE[toObj = b[to]] !== 0)
          addQMove(node, frMove | (toObj << MOVE_TOOBJ_BITS) | to);

        break;

      }
    }

    next++;
    count++
  }

}

//}}}
//{{{  iterator

function getNextMove (node) {

  switch (node.stage) {

    case 0: {
      // node.moves

      if (node.next !== node.numMoves) {

        let maxM = 0;

        const moves = node.moves;
        const ranks = node.ranks;
        const next  = node.next;
        const num   = node.numMoves;

        let maxR = -INF;
        let maxI = 0;

        for (let i=next; i < num; i++) {
          if (ranks[i] > maxR) {
            maxR = ranks[i];
            maxI = i;
          }
        }

        maxM = moves[maxI]

        moves[maxI] = moves[next];
        ranks[maxI] = ranks[next];

        node.base = maxR;

        node.next++;

        return maxM;

      }

      else {

        node.stage++;
        node.next = 0;

        rankSlides(node);

      }

    }

    case 1: {
      // node.moves2

      if (node.next !== node.numMoves2) {

        let maxM = 0;

        const moves = node.moves2;
        const ranks = node.ranks2;
        const next  = node.next;
        const num   = node.numMoves2;

        let maxR = -INF;
        let maxI = 0;

        for (let i=next; i < num; i++) {
          if (ranks[i] > maxR) {
            maxR = ranks[i];
            maxI = i;
          }
        }

        maxM = moves[maxI]

        moves[maxI] = moves[next];
        ranks[maxI] = ranks[next];

        node.base = maxR;

        node.next++;

        return maxM;

      }

      else {

        return 0;

      }

    }

  }
}

function rankSlides (node) {

  for (let i=0; i < node.numMoves2; i++) {

    const move  = node.moves2[i];
    const to    = (move & MOVE_TO_MASK)    >>> MOVE_TO_BITS;
    const frObj = (move & MOVE_FROBJ_MASK) >>> MOVE_FROBJ_BITS;

    const hisScore = objHistory[(frObj << 8) + to];

    if (hisScore === BASE_HISSLIDE) {

      const fr          = (move & MOVE_FR_MASK) >>> MOVE_FR_BITS;
      const slideScores = SLIDE_SCORES[frObj];

      node.ranks2[i] = BASE_SLIDE + slideScores[to] - slideScores[fr];

    }

    else {

      node.ranks2[i] = hisScore;

    }
  }
}

function addSlide (node, move) {

  const m = move & MOVE_CLEAN_MASK;

  if (m === node.hashMove) {
    node.moves[node.numMoves]   = move;
    node.ranks[node.numMoves++] = BASE_HASH;
  }

  else if (m === node.mateKiller) {
    node.moves[node.numMoves]   = move;
    node.ranks[node.numMoves++] = BASE_MATEKILLER;
  }

  else if (m === node.killer1) {
    node.moves[node.numMoves]   = move;
    node.ranks[node.numMoves++] = BASE_MYKILLERS + 1;
  }

  else if (m === node.killer2) {
    node.moves[node.numMoves]   = move;
    node.ranks[node.numMoves++] = BASE_MYKILLERS;
  }

  else if (node.grandparentNode !== null && m === node.grandparentNode.killer1) {
    node.moves[node.numMoves]   = move;
    node.ranks[node.numMoves++] = BASE_GPKILLERS + 1;
  }

  else if (node.grandparentNode !== null && m === node.grandparentNode.killer2) {
    node.moves[node.numMoves]   = move;
    node.ranks[node.numMoves++] = BASE_GPKILLERS;
  }

  else {
    node.moves2[node.numMoves2++] = move;  // defer ranking until later
  }

}

function addCastle (node, move) {

  const m = move & MOVE_CLEAN_MASK;

  if (m === node.hashMove) {
    node.moves[node.numMoves]   = move;
    node.ranks[node.numMoves++] = BASE_HASH;
  }

  else if (m === node.mateKiller) {
    node.moves[node.numMoves]   = move;
    node.ranks[node.numMoves++] = BASE_MATEKILLER;
  }

  else if (m === node.killer1) {
    node.moves[node.numMoves]   = move;
    node.ranks[node.numMoves++] = BASE_MYKILLERS + 1;
  }

  else if (m === node.killer2) {
    node.moves[node.numMoves]   = move;
    node.ranks[node.numMoves++] = BASE_MYKILLERS;
  }

  else if (node.grandparentNode !== null && m === node.grandparentNode.killer1) {
    node.moves[node.numMoves]   = move;
    node.ranks[node.numMoves++] = BASE_GPKILLERS + 1;
  }

  else if (node.grandparentNode !== null && m === node.grandparentNode.killer2) {
    node.moves[node.numMoves]   = move;
    node.ranks[node.numMoves++] = BASE_GPKILLERS;
  }

  else {
    node.moves[node.numMoves]   = move;
    node.ranks[node.numMoves++] = BASE_CASTLING;
  }

}

function addCapture (node, move) {

  const m = move & MOVE_CLEAN_MASK;

  if (m === node.hashMove) {
    node.moves[node.numMoves]   = move;
    node.ranks[node.numMoves++] = BASE_HASH;
  }

  else {

    const victim = RANK_VECTOR[((move & MOVE_TOOBJ_MASK) >>> MOVE_TOOBJ_BITS) & PIECE_MASK];
    const attack = RANK_VECTOR[((move & MOVE_FROBJ_MASK) >>> MOVE_FROBJ_BITS) & PIECE_MASK];

    if (victim > attack) {
      node.moves[node.numMoves]   = move;
      node.ranks[node.numMoves++] = BASE_GOODTAKES + (victim << 6) - attack;
    }

    else if (victim === attack) {
      node.moves[node.numMoves]   = move;
      node.ranks[node.numMoves++] = BASE_EVENTAKES + (victim << 6) - attack;
    }

    else {

      if (m === node.mateKiller) {
        node.moves[node.numMoves]   = move;
        node.ranks[node.numMoves++] = BASE_MATEKILLER;
      }

      else if (m === node.killer1) {
        node.moves[node.numMoves]   = move;
        node.ranks[node.numMoves++] = BASE_MYKILLERS + 1;
      }

      else if (m === node.killer2) {
        node.moves[node.numMoves]   = move;
        node.ranks[node.numMoves++] = BASE_MYKILLERS;
      }

      else if (node.grandparentNode !== null && m === node.grandparentNode.killer1) {
        node.moves[node.numMoves]   = move;
        node.ranks[node.numMoves++] = BASE_GPKILLERS + 1;
      }

      else if (node.grandparentNode !== null && m === node.grandparentNode.killer2) {
        node.moves[node.numMoves]   = move;
        node.ranks[node.numMoves++] = BASE_GPKILLERS;
      }

      else {
        node.moves[node.numMoves]   = move;
        node.ranks[node.numMoves++] = BASE_BADTAKES + (victim << 6) - attack;
      }

    }
  }
}

function addPromotion (node, move) {

  const m = move & MOVE_CLEAN_MASK;

  if ((m | QPRO) === node.hashMove) {
    node.moves[node.numMoves]   = move | QPRO;
    node.ranks[node.numMoves++] = BASE_HASH;
  }
  else {
    node.moves[node.numMoves]   = move | QPRO;
    node.ranks[node.numMoves++] = BASE_PROMOTES + QUEEN;
  }

  if ((m | RPRO) === node.hashMove) {
    node.moves[node.numMoves]   = move | RPRO;
    node.ranks[node.numMoves++] = BASE_HASH;
  }
  else {
    node.moves[node.numMoves]   = move | RPRO;
    node.ranks[node.numMoves++] = BASE_PROMOTES + ROOK;
  }

  if ((m | BPRO) === node.hashMove) {
    node.moves[node.numMoves]   = move | BPRO;
    node.ranks[node.numMoves++] = BASE_HASH;
  }
  else {
    node.moves[node.numMoves]   = move | BPRO;
    node.ranks[node.numMoves++] = BASE_PROMOTES + BISHOP;
  }

  if ((m | NPRO) === node.hashMove) {
    node.moves[node.numMoves]   = move | NPRO;
    node.ranks[node.numMoves++] = BASE_HASH;
  }
  else {
    node.moves[node.numMoves]   = move | NPRO;
    node.ranks[node.numMoves++] = BASE_PROMOTES + KNIGHT;
  }

}

function addEPTake (node, move) {

  const m = move & MOVE_CLEAN_MASK;

  if ((m | MOVE_EPTAKE_MASK) === node.hashMove) {
    node.moves[node.numMoves]   = move;
    node.ranks[node.numMoves++] = BASE_HASH;
  }

  else {
    node.moves[node.numMoves]   = move;
    node.ranks[node.numMoves++] = BASE_EPTAKES;
  }

}

function addQMove (node, move) {

  const m = move & MOVE_CLEAN_MASK;
  const n = node.numMoves++;

  node.moves[n] = move;

  if (m === node.hashMove)
    node.ranks[n] = BASE_HASH;

  else if ((move & MOVE_PROMOTE_MASK) !== 0) {
    if ((move & MOVE_NOISY_MASK) !== 0)
      node.ranks[n] = BASE_PROMOTES + ((move & MOVE_PROMAS_MASK) >>> MOVE_PROMAS_BITS) + 8;  // QRBN capture
    else
      node.ranks[n] = BASE_PROMOTES + ((move & MOVE_PROMAS_MASK) >>> MOVE_PROMAS_BITS);      // QRBN slide (allowed in qs)
  }

  else if ((move & MOVE_EPTAKE_MASK) !== 0)
    node.ranks[n] = BASE_EPTAKES;

  else {
    const victim = RANK_VECTOR[((move & MOVE_TOOBJ_MASK) >>> MOVE_TOOBJ_BITS) & PIECE_MASK];
    const attack = RANK_VECTOR[((move & MOVE_FROBJ_MASK) >>> MOVE_FROBJ_BITS) & PIECE_MASK];

    if (victim > attack)
      node.ranks[n] = BASE_GOODTAKES + (victim << 6) - attack;

    else if (victim === attack)
      node.ranks[n] = BASE_EVENTAKES + (victim << 6) - attack;

    else
      node.ranks[n] = BASE_BADTAKES + (victim << 6) - attack;
  }

}

function addQPromotion (node, move) {

  addQMove (node, move | (QUEEN-2)  << MOVE_PROMAS_BITS);
  addQMove (node, move | (ROOK-2)   << MOVE_PROMAS_BITS);
  addQMove (node, move | (BISHOP-2) << MOVE_PROMAS_BITS);
  addQMove (node, move | (KNIGHT-2) << MOVE_PROMAS_BITS);

}

function addKiller (node, score, move) {

  move = move & MOVE_CLEAN_MASK;

  if (move === node.hashMove)
    return;

  if ((move & (MOVE_EPTAKE_MASK | MOVE_PROMOTE_MASK)) !== 0)
    return;  // before killers in move ordering.

  if ((move & MOVE_TOOBJ_MASK) !== 0) {

    const victim = RANK_VECTOR[((move & MOVE_TOOBJ_MASK) >>> MOVE_TOOBJ_BITS) & PIECE_MASK];
    const attack = RANK_VECTOR[((move & MOVE_FROBJ_MASK) >>> MOVE_FROBJ_BITS) & PIECE_MASK];

    if (victim >= attack)
      return; // before killers in move ordering.
  }

  if (score >= MINMATE && score <= MATE) {
    node.mateKiller = move;
    if (node.killer1 === move)
      node.killer1 = 0;
    if (node.killer2 === move)
      node.killer2 = 0;
    return;
  }

  if (node.killer1 === move || node.killer2 === move) {
    return;
  }

  if (node.killer1 === 0) {
    node.killer1 = move;
    return;
  }

  if (node.killer2 === 0) {
    node.killer2 = move;
    return;
  }

  const tmp    = node.killer1;
  node.killer1 = move;
  node.killer2 = tmp;

}

//}}}
//{{{  history

const objHistory = new Uint32Array(15 * 256);

function addHistory (bonus, move) {

  const frObj = (move & MOVE_FROBJ_MASK) >>> MOVE_FROBJ_BITS;
  const to    = (move & MOVE_TO_MASK)    >>> MOVE_TO_BITS;

  objHistory[(frObj << 8) + to] += bonus;

}

//}}}

//}}}
//{{{  evaluate

function evaluate (node, turn) {

  // init

  const numPieces = wCount + bCount;

  const wNumQueens  = wCounts[QUEEN];
  const wNumRooks   = wCounts[ROOK];
  const wNumBishops = wCounts[BISHOP];
  const wNumKnights = wCounts[KNIGHT];
  const wNumPawns   = wCounts[PAWN];

  const bNumQueens  = bCounts[QUEEN];
  const bNumRooks   = bCounts[ROOK];
  const bNumBishops = bCounts[BISHOP];
  const bNumKnights = bCounts[KNIGHT];
  const bNumPawns   = bCounts[PAWN];

  // draw?

  if (numPieces === 2)
    return 0;

  if (numPieces === 3 && (wNumKnights !== 0 || wNumBishops !== 0 || bNumKnights !== 0 || bNumBishops !== 0))
    return 0;

  if (numPieces === 4 && (wNumKnights !== 0 || wNumBishops !== 0) && (bNumKnights !== 0 || bNumBishops !== 0))
    return 0;

  if (numPieces === 4 && (wNumKnights === 2 || bNumKnights === 2))
    return 0;

  if (numPieces === 5 && wNumKnights === 2 && (bNumKnights !== 0 || bNumBishops !== 0))
    return 0;

  if (numPieces === 5 && bNumKnights === 2 && (wNumKnights !== 0 || wNumBishops !== 0))
    return 0;

  if (numPieces === 5 && wNumBishops === 2 && bNumBishops !== 0)
    return 0;

  if (numPieces === 5 && bNumBishops === 2 && wNumBishops !== 0)
    return 0;

  if (numPieces === 4 && wNumRooks !== 0 && bNumRooks !== 0)
    return 0;

  if (numPieces === 4 && wNumQueens !== 0 && bNumQueens !== 0)
    return 0;

  return netEval(node, turn);

}

const WB_OFFSET_DIAG1 = new Int8Array([-13, 13]);
const WB_OFFSET_DIAG2 = new Int8Array([-11, 11]);

const QS = new Uint8Array([0,0,3,3,5,9,0]);

function quickSee (turn, move) {

  if ((move & MOVE_SPECIAL_MASK) !== 0)
    return 0;

  const frObj   = (move & MOVE_FROBJ_MASK) >>> MOVE_FROBJ_BITS;
  const frPiece = frObj & PIECE_MASK;

  if (frPiece === PAWN)
    return 0;

  const to    = (move & MOVE_TO_MASK   ) >>> MOVE_TO_BITS;
  const toObj = (move & MOVE_TOOBJ_MASK) >>> MOVE_TOOBJ_BITS;

  const cx = turn >>> 3;

  const nextTurn = turn ^ BLACK;

  const p1 = (bdB[to + WB_OFFSET_DIAG1[cx]] === (PAWN | nextTurn)) | 0;
  const p2 = (bdB[to + WB_OFFSET_DIAG2[cx]] === (PAWN | nextTurn)) | 0;

  if (toObj === 0 && (p1 !== 0 || p2 !== 0))
    return -1;

  const toPiece = toObj & PIECE_MASK;
  const dodgy   = (QS[frPiece] > QS[toPiece]) | 0;

  if (dodgy !== 0 && (p1 !== 0 || p2 !== 0))
    return -1;

  return 0;

}

//}}}
//{{{  search

const LMR_LOOKUP = new Uint8Array(MAX_PLY * MAX_MOVES);  // see initSearch()

//{{{  stats

let statsStartTime = 0;
let statsNodes     = 0;  // @i64
let statsMoveTime  = 0;
let statsHardTime  = 0;  // a fail low re-search may run past statsMoveTime but not past this
let statsSoftNodes = 0;  // stop between id iterations when reached
let statsHardNodes = 0;  // stop mid search when reached
let statsTimeOut   = 0;
let statsSelDepth  = 0;
let statsBestMove  = 0;
let statsBestScore = 0;

function initStats () {

  statsStartTime = now();
  statsNodes     = 0;
  statsMoveTime  = 0;
  statsHardTime  = 0;
  statsSoftNodes = 0;
  statsHardNodes = 0;
  statsTimeOut   = 0;
  statsSelDepth  = 0;
  statsBestMove  = 0;
  statsBestScore = 0;

}

function checkTime () {

  if (statsMoveTime > 0) {

    const elapsed = now() - statsStartTime;

    if (statsBestMove && elapsed >= statsMoveTime)
      statsTimeOut = 1;

    // after a fail low there is no best move yet. rather than lose on time, stop at the
    // hard limit and let go() fall back to the last exact result

    else if (statsBestMove === 0 && multiPVNum > 0 && elapsed >= statsHardTime)
      statsTimeOut = 1;

  }

  if (statsBestMove && statsHardNodes > 0 && statsNodes >= statsHardNodes)

    statsTimeOut = 1;

}

//}}}
//{{{  reporting

let multiPV = 1;

// multipv lines, best first. fixed arrays rather than objects so the search stays easy to transpile.
// slot MAX_MULTIPV-1 is scratch for the sort, so the most lines is MAX_MULTIPV-1.
//
// In an iteration go() searches the lines in turn. rootSearch() skips the moves of the lines
// already found in this iteration, multiPVMove[0..rootNumExcluded-1], so each line is the best
// of the remaining moves. rootNumLegal is how many legal moves rootSearch() had left to look at.

const MAX_MULTIPV = 501;

const multiPVMove  = new Uint32Array(MAX_MULTIPV);
const multiPVScore = new Int32Array(MAX_MULTIPV);
const multiPVPvLen = new Int32Array(MAX_MULTIPV);
const multiPVPv    = new Uint32Array(MAX_MULTIPV * MAX_MOVES);

let multiPVNum = 0;

function multiPVCopy (to, fr) {

  multiPVMove[to]  = multiPVMove[fr];
  multiPVScore[to] = multiPVScore[fr];
  multiPVPvLen[to] = multiPVPvLen[fr];

  multiPVPv.set(multiPVPv.subarray(fr * MAX_MOVES, fr * MAX_MOVES + multiPVPvLen[fr]), to * MAX_MOVES);

}

// store the root pv as line slot

function multiPVSet (slot, move, score) {

  multiPVMove[slot]  = move;
  multiPVScore[slot] = score;
  multiPVPvLen[slot] = rootNode.pvLen;

  multiPVPv.set(rootNode.pv.subarray(0, rootNode.pvLen), slot * MAX_MOVES);

  if (slot >= multiPVNum)
    multiPVNum = slot + 1;

}

// slots 0..n-2 are sorted best first; move slot n-1 into place

function multiPVSort (n) {

  const scratch = MAX_MULTIPV - 1;

  let i = n - 1;

  if (i <= 0 || multiPVScore[i] <= multiPVScore[i-1])
    return;

  multiPVCopy(scratch, i);

  while (i > 0 && multiPVScore[i-1] < multiPVScore[scratch]) {
    multiPVCopy(i, i-1);
    i--;
  }

  multiPVCopy(i, scratch);

}

let rootNumExcluded = 0;  // see rootSearch()
let rootNumLegal    = 0;

function rootIsExcluded (move) {

  const m = move & MOVE_CLEAN_MASK;

  for (let i=0; i < rootNumExcluded; i++) {
    if ((multiPVMove[i] & MOVE_CLEAN_MASK) === m)
      return 1;
  }

  return 0;

}

let reportedMove = 0;  // the first move of the last pv sent

function report (units, value, depth) {

  reportedMove = rootNode.pvLen > 0 ? rootNode.pv[rootNode.pvLen-1] : 0;

  let pvStr = 'pv';
  for (let i=rootNode.pvLen-1; i >= 0; i--)
    pvStr += ' ' + formatMove(rootNode.pv[i]);

  const tim     = now() - statsStartTime;
  const nps     = (statsNodes * 1000) / tim | 0;
  const nodeStr = 'nodes ' + statsNodes + ' time ' + tim + ' nps ' + nps;

  const depthStr = 'depth ' + depth + ' seldepth ' + statsSelDepth;
  const scoreStr = 'score ' + units + ' ' + value;
  const hashStr  = 'hashfull ' + (1000 * ttHashUsed / ttSize | 0);

  uciSend('info', depthStr, scoreStr, nodeStr, hashStr, pvStr);

}

function reportScore (score, depth) {

  if (Math.abs(score) > MINMATE) {

    let mateScore = (MATE - Math.abs(score) + 1) / 2 | 0;
    if (score < 0)
      mateScore = -mateScore;

    report('mate', mateScore, depth);

  }

  else {

    report('cp', score, depth);

  }

}

function reportMultiPV (depth) {

  const tim     = now() - statsStartTime;
  const nps     = (statsNodes * 1000) / tim | 0;
  const nodeStr = 'nodes ' + statsNodes + ' time ' + tim + ' nps ' + nps;

  const depthStr = 'depth ' + depth + ' seldepth ' + statsSelDepth;
  const hashStr  = 'hashfull ' + (1000 * ttHashUsed / ttSize | 0);

  const n = Math.min(multiPV, multiPVNum);

  for (let i = 0; i < n; i++) {

    const pvLen = multiPVPvLen[i];
    const pvOff = i * MAX_MOVES;
    const s     = multiPVScore[i];

    let pvStr = 'pv';
    for (let j = pvLen - 1; j >= 0; j--)
      pvStr += ' ' + formatMove(multiPVPv[pvOff + j]);

    let scoreStr = '';
    if (Math.abs(s) > MINMATE) {
      let mateScore = (MATE - Math.abs(s) + 1) / 2 | 0;
      if (s < 0)
        mateScore = -mateScore;
      scoreStr = 'score mate ' + mateScore;
    }
    else {
      scoreStr = 'score cp ' + s;
    }

    uciSend('info', depthStr, 'multipv', (i + 1), scoreStr, nodeStr, hashStr, pvStr);
  }
}

function collectPV(node, move) {

  const cNode = node.childNode;

  node.pv.set(cNode.pv.subarray(0, cNode.pvLen), 0);

  node.pvLen            = cNode.pvLen;
  node.pv[node.pvLen++] = move;

}

//}}}
//{{{  go
//
// When canYield is set (commands from stdin/onmessage), go() yields to the
// host after each rootSearch so stop/isready/quit can be picked up from
// the command queue. When not set (bench etc.) there are no awaits so go()
// runs synchronously as before.
//
// go() is Ethereal shaped.
//

async function go (maxPly, canYield) {

  let bestMoveStr = '';
  let alpha       = 0;
  let beta        = 0;
  let score       = 0;
  let delta       = 0;
  let depth       = 0;

  const numLines = Math.min(multiPV, MAX_MULTIPV - 1);

  multiPVNum      = 0;
  rootNumExcluded = 0;
  rootNumLegal    = 0;

  for (let ply=1; ply <= maxPly; ply++) {
    // id

    for (let pvIdx=0; pvIdx < numLines; pvIdx++) {
      // one line. slots 0..pvIdx-1 hold the lines found so far in this iteration and are
      // excluded by rootSearch; slots pvIdx.. still hold the previous iteration's lines.

      rootNumExcluded = pvIdx;

      alpha = -INF;
      beta  = INF;
      delta = 10;
      depth = ply;

      if (ply >= 4 && pvIdx < multiPVNum) {
        alpha = Math.max(-INF, multiPVScore[pvIdx] - delta);
        beta  = Math.min(INF,  multiPVScore[pvIdx] + delta);
      }

      while (1) {
        // asp

        score = rootSearch(rootNode, depth, bdTurn, alpha, beta);

        if (statsTimeOut || rootNumLegal === 0)
          break;

        delta += delta/2 | 0;

        if (score <= alpha) {
          // upper bound

          beta  = Math.min(INF, ((alpha + beta) / 2) | 0);
          alpha = Math.max(-INF, alpha - delta);

          if (numLines === 1)
            report('upperbound', score, depth);

          if (pvIdx === 0 && !statsSoftNodes)
            statsBestMove = 0;

        }

        else if (score >= beta) {
          // lower bound

          beta = Math.min(INF, beta + delta);

          if (numLines === 1)
            report('lowerbound', score, depth);

          depth = Math.max(1, depth-1);

        }

        else {
          // exact

          multiPVSet(pvIdx, statsBestMove, score);

          if (numLines === 1) {

            reportScore(score, depth);

          }

          else {

            multiPVSort(pvIdx + 1);

            statsBestMove  = multiPVMove[0];
            statsBestScore = multiPVScore[0];

            reportMultiPV(depth);

          }

          break;

        }

        if (canYield && await checkStop())
          break;

      }

      if (statsTimeOut || rootNumLegal <= 1)
        break;  // out of time, or this line used the last legal move so there are no more lines

    }

    if (statsTimeOut)
      break;

    // soft node limit: stop between iterations once the node count is reached

    if (statsBestMove && statsSoftNodes > 0 && statsNodes >= statsSoftNodes)
      break;

    if (canYield && await checkStop())
      break;

  }

  // a move that became best in an iteration that then ran out of time has not
  // been reported yet. report it so that the last pv starts with the bestmove

  const pvMove = rootNode.pvLen > 0 ? rootNode.pv[rootNode.pvLen-1] : 0;

  if (numLines === 1 && statsBestMove !== 0 && statsBestMove !== reportedMove && pvMove === statsBestMove)
    reportScore(statsBestScore, depth);

  // multipv with nothing reported yet (a single legal move stops the search at ply 1)

  if (numLines > 1 && multiPVNum === 0 && statsBestMove !== 0) {
    multiPVSet(0, statsBestMove, statsBestScore);
    reportMultiPV(depth);
  }

  // after a fail low statsBestMove is 0, so fall back to the last exact result.
  // with more than one line statsBestMove may be a lower line's move if the search
  // was stopped part way through an iteration, so use the best complete line

  let bestMove = statsBestMove || (multiPVNum ? multiPVMove[0] : 0);

  if (numLines > 1 && multiPVNum > 0)
    bestMove = multiPVMove[0];

  bestMoveStr = formatMove(bestMove);

  uciSend('bestmove', bestMoveStr);

}

//}}}
//{{{  rootSearch

function rootSearch (node, depth, turn, alpha, beta) {

  // check time

  node.pvLen = 0;

  if (node.childNode === null) {
    statsTimeOut = 1;
    return 0;
  }

  statsNodes++;

  const nextTurn = turn ^ COLOR_MASK;
  const oAlpha   = alpha;
  const inCheck  = isKingAttacked(nextTurn);
  const doLMR    = (depth >= 3) | 0;

  let numLegalMoves = 0;
  let numPrunes     = 0;
  let move          = 0;
  let bestMove      = 0;
  let score         = 0;
  let bestScore     = -INF;
  let R             = 0;
  let E             = 0;

  score = ttGet(node, depth, alpha, beta);  // load hash move and hash eval

  node.inCheck = inCheck;
  node.ev      = node.hashEval !== INF ? node.hashEval : evaluate(node, turn);

  ttUpdateEval(node.ev);
  cache(node);
  genMoves(node, turn);

  while ((move = getNextMove(node)) !== 0) {

    if (rootNumExcluded !== 0 && rootIsExcluded(move) !== 0)
      continue;  // multipv: already a line in this iteration

    makeMoveA(node, move);

    // legal?

    if ((move & MOVE_LEGAL_MASK) === 0 && isKingAttacked(nextTurn) !== 0) {

      unmakeMove(node, move);

      uncacheA(node);

      continue;

    }

    numLegalMoves++;
    if (node.base <= BASE_PRUNABLE)
      numPrunes++;

    // send current move to UCI?

    if (statsNodes > 10000000)
      uciSend('info currmove ' + formatMove(move) + ' currmovenumber ' + numLegalMoves);

    // extend/reduce

    E = 0;
    R = 0;

    if (inCheck !== 0) {
      E = 1;
    }

    else if (doLMR !== 0 && numLegalMoves > 4) {
      R = LMR_LOOKUP[(depth << 8) + numPrunes];
    }

    const nullWindow = (numLegalMoves > 1 || R) | 0;

    score = alpha;

    if (nullWindow !== 0)
      score = -search(node.childNode, depth+E-R-1, nextTurn, -alpha-1, -alpha);

    if (statsTimeOut === 0 && (nullWindow === 0 || score > alpha))
      score = -search(node.childNode, depth+E-1, nextTurn, -beta, -alpha);

    // unmake move

    unmakeMove(node, move);

    uncacheA(node);

    if (statsTimeOut !== 0)
      return 0;

    if (score > bestScore) {

      bestScore = score;
      bestMove  = move;

      if (bestScore > alpha) {

        collectPV(node, move);

        alpha = bestScore;

        statsBestMove  = bestMove;
        statsBestScore = bestScore;

        if (bestScore >= beta) {
          addKiller(node, bestScore, bestMove);
          if ((move & MOVE_NOISY_MASK) === 0)
            addHistory(Math.imul(Math.imul(depth, depth), depth), bestMove);
          if (rootNumExcluded === 0)
            ttPut(TT_BETA, depth, bestScore, bestMove, node.ply, alpha, beta, node.ev);
          return bestScore;
        }

        else {
          if ((move & MOVE_NOISY_MASK) === 0)
            addHistory(Math.imul(depth, depth), bestMove);
        }
      }
    }

    else {
      if ((move & MOVE_NOISY_MASK) === 0)
        addHistory(-depth, move);
    }
  }

  // update tt etc

  rootNumLegal = numLegalMoves;

  if (rootNumExcluded !== 0)
    return bestScore;  // multipv: a restricted move set, so not the position's score; keep it out of the tt

  if (numLegalMoves === 1)
    statsTimeOut = 1;  // only one legal move so don't waste any more time

  if (numLegalMoves === 0) {
    statsTimeOut = 1;  // silly position
    statsBestMove = 0;
    statsBestScore = 0;
  }

  if (bestScore > oAlpha) {
    ttPut(TT_EXACT, depth, bestScore, bestMove, node.ply, alpha, beta, node.ev);
    return bestScore;
  }
  else {
    ttPut(TT_ALPHA, depth, bestScore, bestMove, node.ply, alpha, beta, node.ev);
    return bestScore;
  }

}

//}}}
//{{{  search

function search (node, depth, turn, alpha, beta) {

  // check time

  node.pvLen = 0;

  if (node.childNode === null) {
    statsTimeOut = 1;
    return 0;
  }

  checkTime();
  if (statsTimeOut !== 0)
    return 0;

  if (node.ply > statsSelDepth)
    statsSelDepth = node.ply;

  const nextTurn = turn ^ COLOR_MASK;
  const pvNode   = (beta !== (alpha + 1)) | 0;

  // mate distance pruning

  const matingValue1 = MATE - node.ply;

  if (matingValue1 < beta) {
     beta = matingValue1;
     if (alpha >= matingValue1)
       return matingValue1;
  }

  const matingValue2 = -MATE + node.ply;

  if (matingValue2 > alpha) {
     alpha = matingValue2;
     if (beta <= matingValue2)
       return matingValue2;
  }

  // check for draws

  if (isDraw() !== 0)
    return 0;

  const inCheck = isKingAttacked(nextTurn);

  // horizon

  if (inCheck === 0 && depth <= 0)
    return qSearch(node, -1, turn, alpha, beta);

  depth = Math.max(depth,0);

  let score = 0;

  // try tt

  score = ttGet(node, depth, alpha, beta);  // sets/clears node.hashMove and node.hashEval

  if (pvNode === 0 && score !== TTSCORE_UNKNOWN)
    return score;

  const doBeta = ((pvNode === 0 && inCheck === 0 && beta < MINMATE)) | 0;

  let R = 0;
  let E = 0;

  const ev = node.hashEval !== INF ? node.hashEval : evaluate(node, turn);

  // improving

  var improving = 0;

  if (inCheck === 0) {
    const n2 = node.grandparentNode;
    if (n2 !== null) {
      if (n2.inCheck === 0 && ev > n2.ev)
        improving = 1;
      else if (n2.inCheck !== 0) {
        const n4 = n2.grandparentNode;
        if (n4 !== null && n4.inCheck === 0 && ev > n4.ev)
          improving = 1;
      }
    }
  }

  // beta prune

  if (doBeta !== 0 && depth <= 8 && (ev - Math.imul(depth, 100)) >= (beta - Math.imul(improving, 50)))
    return ev;

  // alpha prune

  // hack if (pvNode == 0 && inCheck === 0 && alpha > -MINMATE && depth <= 4 && (ev + 900 * depth) <= alpha) {
    //const qs = qSearch(node, -1, turn, alpha, alpha + 1);
    //if (qs <= alpha) {
      //return qs;
    //}
  //}

  node.inCheck = inCheck;
  node.ev      = ev;

  cache(node);

  // NMP

  //const isPawnEG = (wCount == wCounts[PAWN]+1 && bCount == bCounts[PAWN]+1) | 0;

  if (doBeta !== 0 && depth > 2 && ev > beta) {

    R = 3 + improving;

    loHash ^= loEP[bdEp];
    hiHash ^= hiEP[bdEp];

    bdEp = 0;

    loHash ^= loEP[bdEp];
    hiHash ^= hiEP[bdEp];

    loHash ^= loTurn;
    hiHash ^= hiTurn;

    repLo = repHi;

    node.childNode.ueType   = UE_COPY;  // same pieces, so the child inherits our accumulators
    node.childNode.accDirty = 1;

    score = -search(node.childNode, depth-R-1, nextTurn, -beta, -beta+1);

    uncacheA(node);

    if (score >= beta) {
      if (score > MINMATE)
        score = beta;
      return score;
    }

    if (statsTimeOut !== 0)
      return 0;
  }

  const oAlpha = alpha;
  const doFP   = (inCheck === 0 && depth <= 4) | 0;
  const doLMR  = (inCheck === 0 && depth >= 3) | 0;
  const doLMP  = (pvNode === 0 && inCheck === 0 && depth <= 2) | 0;
  const doIIR  = (node.hashMove === 0 && pvNode !== 0 && depth > 3) | 0;

  let bestScore     = -INF;
  let move          = 0;
  let bestMove      = 0;
  let numLegalMoves = 0;
  let numPrunes     = 0;

  // IIR
  //
  // https://www.talkchess.com/forum3/viewtopic.php?f=7&t=74769
  //

  if (doIIR !== 0) {

    depth -= 1;

  }

  ttUpdateEval(ev);
  genMoves(node, turn);

  statsNodes++;

  while ((move = getNextMove(node)) !== 0) {

    // prune

    const prune = (numLegalMoves > 0 && node.base <= BASE_PRUNABLE && alpha > -MINMATE) | 0;

    if (doLMP !== 0 && prune !== 0 && numPrunes > Math.imul(depth, 5))
      continue;

    if (doFP !== 0 && prune !== 0 && (ev + Math.imul(depth, 120)) < alpha)
      continue;

    makeMoveA(node, move);

    // legal

    if ((move & MOVE_LEGAL_MASK) === 0 && isKingAttacked(nextTurn) !== 0) {

      unmakeMove(node, move);

      uncacheA(node);

      continue;

    }

    numLegalMoves++;
    if (node.base <= BASE_PRUNABLE)
      numPrunes++;

    // extend/reduce

    E = 0;
    R = 0;

    if (inCheck !== 0 && (pvNode !== 0 || depth < 5)) {
      E = 1;
    }

    else if (doLMR !== 0 && numLegalMoves > 4) {
      R = LMR_LOOKUP[(depth << 8) + numPrunes];
    }

    const nullWindow = ((pvNode !== 0 && numLegalMoves > 1) || R) | 0;

    score = alpha;

    if (nullWindow !== 0)
      score = -search(node.childNode, depth+E-R-1, nextTurn, -alpha-1, -alpha);

    if (statsTimeOut === 0 && (nullWindow === 0 || score > alpha))
      score = -search(node.childNode, depth+E-1, nextTurn, -beta, -alpha);

    // unmake move

    unmakeMove(node, move);

    uncacheA(node);

    if (statsTimeOut !== 0)
      return 0;

    if (score > bestScore) {

      bestScore = score;
      bestMove  = move;

      if (bestScore > alpha) {

        if (pvNode !== 0)
          collectPV(node, move);

        alpha = bestScore;

        if (bestScore >= beta) {
          addKiller(node, bestScore, bestMove);
          if ((move & MOVE_NOISY_MASK) === 0)
            addHistory(Math.imul(Math.imul(depth, depth), depth), bestMove);
          ttPut(TT_BETA, depth, bestScore, bestMove, node.ply, alpha, beta, ev);
          return bestScore;
        }

        else {
          if ((move & MOVE_NOISY_MASK) === 0)
            addHistory(Math.imul(depth, depth), bestMove);
        }
      }
    }

    else {
      if ((move & MOVE_NOISY_MASK) === 0)
        addHistory(-depth, move);
    }
  }

  // mate

  if (numLegalMoves === 0) {

    if (inCheck !== 0) {
      //ttPut(TT_EXACT, depth, -MATE + node.ply, 0, node.ply, alpha, beta, ev);
      return -MATE + node.ply;
    }

    else {
      //ttPut(TT_EXACT, depth, 0, 0, node.ply, alpha, beta, ev);
      return 0;
    }

  }

  if (bestScore > oAlpha) {
    ttPut(TT_EXACT, depth, bestScore, bestMove, node.ply, alpha, beta, ev);
    return bestScore;
  }
  else {
    ttPut(TT_ALPHA, depth, bestScore, bestMove, node.ply, alpha, beta, ev);
    return bestScore;
  }

}

//}}}
//{{{  qsearch

function qSearch (node, depth, turn, alpha, beta) {

  // check depth

  node.pvLen = 0;

  if (node.ply > statsSelDepth)
    statsSelDepth = node.ply;

  if (node.childNode === null)
    return evaluate(node, turn);

  const nextTurn = turn ^ COLOR_MASK;

  if (isDraw() !== 0)
    return 0;

  let score = ttGet(node, 0, alpha, beta);  // sets/clears node.hashMove and node.hashEval

  if (score !== TTSCORE_UNKNOWN)
    return score;

  const ev = node.hashEval !== INF ? node.hashEval : evaluate(node, turn);

  if (ev >= beta)
    return ev;
  if (ev >= alpha)
    alpha = ev;

  node.inCheck = 0;  // but not used

  ttUpdateEval(ev);
  cache(node);
  genQMoves(node, turn);

  statsNodes++;

  let numLegalMoves = 0;
  let move          = 0;

  while ((move = getNextMove(node)) !== 0) {

    // prune?

    if ((wCount + bCount) > 6 && (move & MOVE_SPECIAL_MASK) === 0 && ev + 200 + MATERIAL[((move & MOVE_TOOBJ_MASK) >>> MOVE_TOOBJ_BITS) & PIECE_MASK] < alpha)
      continue;

    if (quickSee(turn, move) < 0)
      continue;

    makeMoveA(node, move);

    // legal?

    if (isKingAttacked(nextTurn) !== 0) {

      unmakeMove(node, move);

      uncacheA(node);

      continue;

    }

    numLegalMoves++;

    score = -qSearch(node.childNode, depth-1, nextTurn, -beta, -alpha);

    // unmake move

    unmakeMove(node, move);

    uncacheA(node);

    if (score > alpha) {
      if (score >= beta) {
        ttPut(TT_BETA, 0, beta, 0, node.ply, alpha, beta, ev);
        return score;
      }
      alpha = score;
    }
  }

  ttPut(TT_ALPHA, 0, alpha, 0, node.ply, alpha, beta, ev);

  return alpha;

}

//}}}
//{{{  perft

function perft (node, depth, turn) {

  if (depth === 0)
    return 1;

  const nextTurn = turn ^ COLOR_MASK;
  const inCheck  = isKingAttacked(nextTurn);

  let totalNodes = 0;
  let move       = 0;

  node.inCheck = inCheck;

  node.rights = bdRights;
  node.ep     = bdEp;
  node.repLo  = repLo;
  node.repHi  = repHi;

  genMoves(node, turn);

  while ((move = getNextMove(node)) !== 0) {

    makeMoveA(node, move);

    // legal?

    if ((move & MOVE_LEGAL_MASK) === 0 && isKingAttacked(nextTurn) !== 0) {

      unmakeMove(node, move);

      bdRights = node.rights;
      bdEp     = node.ep;
      repLo    = node.repLo;
      repHi    = node.repHi;

      continue;

    }

    totalNodes += perft(node.childNode, depth-1, nextTurn);

    // unmake move

    unmakeMove(node, move);

    bdRights = node.rights;
    bdEp     = node.ep;
    repLo    = node.repLo;
    repHi    = node.repHi;

  }

  return totalNodes;

}

const PERFTFENS = [
  ['fen rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR             w KQkq -  0 1', 2, 400,       'cpw-pos1-2'],
  ['fen 4k3/8/8/8/8/8/R7/R3K2R                                  w Q    -  0 1', 3, 4729,      'castling-2'],
  ['fen 4k3/8/8/8/8/8/R7/R3K2R                                  w K    -  0 1', 3, 4686,      'castling-3'],
  ['fen 4k3/8/8/8/8/8/R7/R3K2R                                  w -    -  0 1', 3, 4522,      'castling-4'],
  ['fen r3k2r/r7/8/8/8/8/8/4K3                                  b kq   -  0 1', 3, 4893,      'castling-5'],
  ['fen r3k2r/r7/8/8/8/8/8/4K3                                  b q    -  0 1', 3, 4729,      'castling-6'],
  ['fen r3k2r/r7/8/8/8/8/8/4K3                                  b k    -  0 1', 3, 4686,      'castling-7'],
  ['fen r3k2r/r7/8/8/8/8/8/4K3                                  b -    -  0 1', 3, 4522,      'castling-8'],
  ['fen rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR             w KQkq -  0 1', 0, 1,         'cpw-pos1-0'],
  ['fen rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR             w KQkq -  0 1', 1, 20,        'cpw-pos1-1'],
  ['fen rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR             w KQkq -  0 1', 3, 8902,      'cpw-pos1-3'],
  ['fen rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR             w KQkq -  0 1', 4, 197281,    'cpw-pos1-4'],
  ['fen rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR             w KQkq -  0 1', 5, 4865609,   'cpw-pos1-5'],
  ['fen rnbqkb1r/pp1p1ppp/2p5/4P3/2B5/8/PPP1NnPP/RNBQK2R        w KQkq -  0 1', 1, 42,        'cpw-pos5-1'],
  ['fen rnbqkb1r/pp1p1ppp/2p5/4P3/2B5/8/PPP1NnPP/RNBQK2R        w KQkq -  0 1', 2, 1352,      'cpw-pos5-2'],
  ['fen rnbqkb1r/pp1p1ppp/2p5/4P3/2B5/8/PPP1NnPP/RNBQK2R        w KQkq -  0 1', 3, 53392,     'cpw-pos5-3'],
  ['fen r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -  0 1', 1, 48,        'cpw-pos2-1'],
  ['fen r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -  0 1', 2, 2039,      'cpw-pos2-2'],
  ['fen r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -  0 1', 3, 97862,     'cpw-pos2-3'],
  ['fen 8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8                         w -    -  0 1', 5, 674624,    'cpw-pos3-5'],
  ['fen n1n5/PPPk4/8/8/8/8/4Kppp/5N1N                           b -    -  0 1', 1, 24,        'prom-1    '],
  ['fen 8/5bk1/8/2Pp4/8/1K6/8/8                                 w -    d6 0 1', 6, 824064,    'ccc-1     '],
  ['fen 8/8/1k6/8/2pP4/8/5BK1/8                                 b -    d3 0 1', 6, 824064,    'ccc-2     '],
  ['fen 8/8/1k6/2b5/2pP4/8/5K2/8                                b -    d3 0 1', 6, 1440467,   'ccc-3     '],
  ['fen 8/5k2/8/2Pp4/2B5/1K6/8/8                                w -    d6 0 1', 6, 1440467,   'ccc-4     '],
  ['fen 5k2/8/8/8/8/8/8/4K2R                                    w K    -  0 1', 6, 661072,    'ccc-5     '],
  ['fen 4k2r/8/8/8/8/8/8/5K2                                    b k    -  0 1', 6, 661072,    'ccc-6     '],
  ['fen 3k4/8/8/8/8/8/8/R3K3                                    w Q    -  0 1', 6, 803711,    'ccc-7     '],
  ['fen r3k3/8/8/8/8/8/8/3K4                                    b q    -  0 1', 6, 803711,    'ccc-8     '],
  ['fen r3k2r/1b4bq/8/8/8/8/7B/R3K2R                            w KQkq -  0 1', 4, 1274206,   'ccc-9     '],
  ['fen r3k2r/7b/8/8/8/8/1B4BQ/R3K2R                            b KQkq -  0 1', 4, 1274206,   'ccc-10    '],
  ['fen r3k2r/8/3Q4/8/8/5q2/8/R3K2R                             b KQkq -  0 1', 4, 1720476,   'ccc-11    '],
  ['fen r3k2r/8/5Q2/8/8/3q4/8/R3K2R                             w KQkq -  0 1', 4, 1720476,   'ccc-12    '],
  ['fen 2K2r2/4P3/8/8/8/8/8/3k4                                 w -    -  0 1', 6, 3821001,   'ccc-13    '],
  ['fen 3K4/8/8/8/8/8/4p3/2k2R2                                 b -    -  0 1', 6, 3821001,   'ccc-14    '],
  ['fen 8/8/1P2K3/8/2n5/1q6/8/5k2                               b -    -  0 1', 5, 1004658,   'ccc-15    '],
  ['fen 5K2/8/1Q6/2N5/8/1p2k3/8/8                               w -    -  0 1', 5, 1004658,   'ccc-16    '],
  ['fen 4k3/1P6/8/8/8/8/K7/8                                    w -    -  0 1', 6, 217342,    'ccc-17    '],
  ['fen 8/k7/8/8/8/8/1p6/4K3                                    b -    -  0 1', 6, 217342,    'ccc-18    '],
  ['fen 8/P1k5/K7/8/8/8/8/8                                     w -    -  0 1', 6, 92683,     'ccc-19    '],
  ['fen 8/8/8/8/8/k7/p1K5/8                                     b -    -  0 1', 6, 92683,     'ccc-20    '],
  ['fen K1k5/8/P7/8/8/8/8/8                                     w -    -  0 1', 6, 2217,      'ccc-21    '],
  ['fen 8/8/8/8/8/p7/8/k1K5                                     b -    -  0 1', 6, 2217,      'ccc-22    '],
  ['fen 8/k1P5/8/1K6/8/8/8/8                                    w -    -  0 1', 7, 567584,    'ccc-23    '],
  ['fen 8/8/8/8/1k6/8/K1p5/8                                    b -    -  0 1', 7, 567584,    'ccc-24    '],
  ['fen 8/8/2k5/5q2/5n2/8/5K2/8                                 b -    -  0 1', 4, 23527,     'ccc-25    '],
  ['fen 8/5k2/8/5N2/5Q2/2K5/8/8                                 w -    -  0 1', 4, 23527,     'ccc-26    '],
  ['fen rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR             w KQkq -  0 1', 6, 119060324, 'cpw-pos1-6'],
  ['fen 8/p7/8/1P6/K1k3p1/6P1/7P/8                              w -    -  0 1', 8, 8103790,   'jvm-7     '],
  ['fen n1n5/PPPk4/8/8/8/8/4Kppp/5N1N                           b -    -  0 1', 6, 71179139,  'jvm-8     '],
  ['fen r3k2r/p6p/8/B7/1pp1p3/3b4/P6P/R3K2R                     w KQkq -  0 1', 6, 77054993,  'jvm-9     '],
  ['fen 8/5p2/8/2k3P1/p3K3/8/1P6/8                              b -    -  0 1', 8, 64451405,  'jvm-11    '],
  ['fen r3k2r/pb3p2/5npp/n2p4/1p1PPB2/6P1/P2N1PBP/R3K2R         w KQkq -  0 1', 5, 29179893,  'jvm-12    '],
  ['fen 8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8                         w -    -  0 1', 7, 178633661, 'jvm-10    '],
  ['fen r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -  0 1', 5, 193690690, 'jvm-6     '],
  ['fen 8/2pkp3/8/RP3P1Q/6B1/8/2PPP3/rb1K1n1r                   w -    -  0 1', 6, 181153194, 'ob1       '],
  ['fen rnbqkb1r/ppppp1pp/7n/4Pp2/8/8/PPPP1PPP/RNBQKBNR         w KQkq f6 0 1', 6, 244063299, 'jvm-5     '],
  ['fen 8/2ppp3/8/RP1k1P1Q/8/8/2PPP3/rb1K1n1r                   w -    -  0 1', 6, 205552081, 'ob2       '],
  ['fen 8/8/3q4/4r3/1b3n2/8/3PPP2/2k1K2R                        w K    -  0 1', 6, 207139531, 'ob3       '],
  ['fen 4r2r/RP1kP1P1/3P1P2/8/8/3ppp2/1p4p1/4K2R                b K    -  0 1', 6, 314516438, 'ob4       '],
  ['fen r3k2r/8/8/8/3pPp2/8/8/R3K1RR                            b KQkq e3 0 1', 6, 485647607, 'jvm-1     '],
  ['fen 8/3K4/2p5/p2b2r1/5k2/8/8/1q6                            b -    -  0 1', 7, 493407574, 'jvm-4     '],
  ['fen r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1   w kq   -  0 1', 6, 706045033, 'jvm-2     '],
  ['fen r6r/1P4P1/2kPPP2/8/8/3ppp2/1p4p1/R3K2R                  w KQ   -  0 1', 6, 975944981, 'ob5       '],
  ['fen 4k2r/6K1/8/8/8/8/8/8                                    b k    -  0 1', 4, 2219,      'castling-9'],
  ['fen r3k3/2K5/8/8/8/8/8/8                                    b q    -  0 1', 4, 4999,      'castling-10']
];

//}}}

//{{{  initSearch

function initSearch () {

  for (let p=0; p < MAX_PLY; p++) {
    for (let m=0; m < MAX_MOVES; m++) {
      LMR_LOOKUP[(p << 8) + m] = (1 + p/5 + m/20) | 0;  // stride MAX_MOVES
    }
  }

}

//}}}

//}}}
//{{{  uci

const nodeHost  = (typeof process)    != 'undefined';  // node
const shellHost = (typeof lozzaShell) != 'undefined';  // standalone binary, see tools/shell/src/main.rs
                                                       // otherwise a web worker
const fs = (nodeHost) ? require('fs') : 0;

let silentMode = 0;

function hostExit () {

  if (nodeHost)
    process.exit();

  else if (shellHost)
    lozzaShell.exit(0);

}

//{{{  bench fens
//
// bench fens from https://github.com/AndyGrant/Ethereal
//

const BENCHFENS = [

"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR b KQkQ - 0 1",
"r3k2r/2pb1ppp/2pp1q2/p7/1nP1B3/1P2P3/P2N1PPP/R2QK2R w KQkq a6 0 14",
"4rrk1/2p1b1p1/p1p3q1/4p3/2P2n1p/1P1NR2P/PB3PP1/3R1QK1 b - - 2 24",
"r3qbrk/6p1/2b2pPp/p3pP1Q/PpPpP2P/3P1B2/2PB3K/R5R1 w - - 16 42",
"6k1/1R3p2/6p1/2Bp3p/3P2q1/P7/1P2rQ1K/5R2 b - - 4 44",
"8/8/1p2k1p1/3p3p/1p1P1P1P/1P2PK2/8/8 w - - 3 54",
"7r/2p3k1/1p1p1qp1/1P1Bp3/p1P2r1P/P7/4R3/Q4RK1 w - - 0 36",
"r1bq1rk1/pp2b1pp/n1pp1n2/3P1p2/2P1p3/2N1P2N/PP2BPPP/R1BQ1RK1 b - - 2 10",
"3r3k/2r4p/1p1b3q/p4P2/P2Pp3/1B2P3/3BQ1RP/6K1 w - - 3 87",
"2r4r/1p4k1/1Pnp4/3Qb1pq/8/4BpPp/5P2/2RR1BK1 w - - 0 42",
"4q1bk/6b1/7p/p1p4p/PNPpP2P/KN4P1/3Q4/4R3 b - - 0 37",
"2q3r1/1r2pk2/pp3pp1/2pP3p/P1Pb1BbP/1P4Q1/R3NPP1/4R1K1 w - - 2 34",
"1r2r2k/1b4q1/pp5p/2pPp1p1/P3Pn2/1P1B1Q1P/2R3P1/4BR1K b - - 1 37",
"r3kbbr/pp1n1p1P/3ppnp1/q5N1/1P1pP3/P1N1B3/2P1QP2/R3KB1R b KQkq b3 0 17",
"8/6pk/2b1Rp2/3r4/1R1B2PP/P5K1/8/2r5 b - - 16 42",
"1r4k1/4ppb1/2n1b1qp/pB4p1/1n1BP1P1/7P/2PNQPK1/3RN3 w - - 8 29",
"8/p2B4/PkP5/4p1pK/4Pb1p/5P2/8/8 w - - 29 68",
"3r4/ppq1ppkp/4bnp1/2pN4/2P1P3/1P4P1/PQ3PBP/R4K2 b - - 2 20",
"5rr1/4n2k/4q2P/P1P2n2/3B1p2/4pP2/2N1P3/1RR1K2Q w - - 1 49",
"1r5k/2pq2p1/3p3p/p1pP4/4QP2/PP1R3P/6PK/8 w - - 1 51",
"q5k1/5ppp/1r3bn1/1B6/P1N2P2/BQ2P1P1/5K1P/8 b - - 2 34",
"r1b2k1r/5n2/p4q2/1ppn1Pp1/3pp1p1/NP2P3/P1PPBK2/1RQN2R1 w - - 0 22",
"r1bqk2r/pppp1ppp/5n2/4b3/4P3/P1N5/1PP2PPP/R1BQKB1R w KQkq - 0 5",
"r1bqr1k1/pp1p1ppp/2p5/8/3N1Q2/P2BB3/1PP2PPP/R3K2n b Q - 1 12",
"r1bq2k1/p4r1p/1pp2pp1/3p4/1P1B3Q/P2B1N2/2P3PP/4R1K1 b - - 2 19",
"r4qk1/6r1/1p4p1/2ppBbN1/1p5Q/P7/2P3PP/5RK1 w - - 2 25",
"r7/6k1/1p6/2pp1p2/7Q/8/p1P2K1P/8 w - - 0 32",
"r3k2r/ppp1pp1p/2nqb1pn/3p4/4P3/2PP4/PP1NBPPP/R2QK1NR w KQkq - 1 5",
"3r1rk1/1pp1pn1p/p1n1q1p1/3p4/Q3P3/2P5/PP1NBPPP/4RRK1 w - - 0 12",
"5rk1/1pp1pn1p/p3Brp1/8/1n6/5N2/PP3PPP/2R2RK1 w - - 2 20",
"8/1p2pk1p/p1p1r1p1/3n4/8/5R2/PP3PPP/4R1K1 b - - 3 27",
"8/4pk2/1p1r2p1/p1p4p/Pn5P/3R4/1P3PP1/4RK2 w - - 1 33",
"8/5k2/1pnrp1p1/p1p4p/P6P/4R1PK/1P3P2/4R3 b - - 1 38",
"8/8/1p1kp1p1/p1pr1n1p/P6P/1R4P1/1P3PK1/1R6 b - - 15 45",
"8/8/1p1k2p1/p1prp2p/P2n3P/6P1/1P1R1PK1/4R3 b - - 5 49",
"8/8/1p4p1/p1p2k1p/P2npP1P/4K1P1/1P6/3R4 w - - 6 54",
"8/8/1p4p1/p1p2k1p/P2n1P1P/4K1P1/1P6/6R1 b - - 6 59",
"8/5k2/1p4p1/p1pK3p/P2n1P1P/6P1/1P6/4R3 b - - 14 63",
"8/1R6/1p1K1kp1/p6p/P1p2P1P/6P1/1Pn5/8 w - - 0 67",
"1rb1rn1k/p3q1bp/2p3p1/2p1p3/2P1P2N/PP1RQNP1/1B3P2/4R1K1 b - - 4 23",
"4rrk1/pp1n1pp1/q5p1/P1pP4/2n3P1/7P/1P3PB1/R1BQ1RK1 w - - 3 22",
"r2qr1k1/pb1nbppp/1pn1p3/2ppP3/3P4/2PB1NN1/PP3PPP/R1BQR1K1 w - - 4 12",
"2r2k2/8/4P1R1/1p6/8/P4K1N/7b/2B5 b - - 0 55",
"6k1/5pp1/8/2bKP2P/2P5/p4PNb/B7/8 b - - 1 44",
"2rqr1k1/1p3p1p/p2p2p1/P1nPb3/2B1P3/5P2/1PQ2NPP/R1R4K w - - 3 25",
"r1b2rk1/p1q1ppbp/6p1/2Q5/8/4BP2/PPP3PP/2KR1B1R b - - 2 14",
"6r1/5k2/p1b1r2p/1pB1p1p1/1Pp3PP/2P1R1K1/2P2P2/3R4 w - - 1 36",
"rnbqkb1r/pppppppp/5n2/8/2PP4/8/PP2PPPP/RNBQKBNR b KQkq c3 0 2",
"2rr2k1/1p4bp/p1q1p1p1/4Pp1n/2PB4/1PN3P1/P3Q2P/2RR2K1 w - f6 0 20",
"3br1k1/p1pn3p/1p3n2/5pNq/2P1p3/1PN3PP/P2Q1PB1/4R1K1 w - - 0 23",
"2r2b2/5p2/5k2/p1r1pP2/P2pB3/1P3P2/K1P3R1/7R w - - 23 93"
];

//}}}
//{{{  uciSend

function uciSend () {

  if (silentMode)
    return;

  var s = '';

  for (var i = 0; i < arguments.length; i++)
    s += arguments[i] + ' ';

  //fs.writeSync(1, s + '\n');

  if (nodeHost || shellHost)
    console.log(s);
  else
    postMessage(s);

}

//}}}
//{{{  uciGetInt

function uciGetInt (tokens, key, def) {

  for (let i=0; i < tokens.length; i++)
    if (tokens[i] == key)
      if (i < tokens.length - 1)
        return parseInt(tokens[i+1]);

  return def;

}

//}}}
//{{{  uciGetStr

function uciGetStr (tokens, key, def) {

  const lkey = key.toLowerCase();

  for (let i=0; i < tokens.length; i++)
    if (tokens[i].toLowerCase() == lkey)
      if (i < tokens.length - 1)
        return tokens[i+1];

  return def;

}

//}}}
//{{{  uciGetArr

let uciArrLo = 0;  // set by uciGetArr
let uciArrHi = 0;

function uciGetArr (tokens, key, to) {

  var lo = 0;
  var hi = 0;

  for (let i=0; i < tokens.length; i++) {
    if (tokens[i] == key) {
      lo = i + 1;  //assumes at least one item
      hi = lo;
      for (let j=lo; j < tokens.length; j++) {
        if (tokens[j] == to)
          break;
        hi = j;
      }
    }
  }

  uciArrLo = lo;
  uciArrHi = hi;

}

//}}}
//{{{  uciExec
//
// canYield is only set by uciDrain. A go then returns its promise so the
// drain waits for the search to finish before running the next command.
//

function uciExec (commands, canYield) {

  const cmdList = commands.split('\n');

  for (let c=0; c < cmdList.length; c++ ) {

    let cmdStr = cmdList[c].replace(/(\r\n|\n|\r)/gm,"");

    cmdStr = cmdStr.trim();
    cmdStr = cmdStr.replace(/\s+/g,' ');

    const tokens = cmdStr.split(' ');

    let cmd = tokens[0];

    if (!cmd)
      continue;

    switch (cmd) {

      case 'isready': {
        // isready

        uciSend('readyok');

        break;

      }

      case 'position':
      case 'p': {
        // position

        if (ttSize == 1) {
          newGame();
        }

        let bd     = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
        let turn   = 'w';
        let rights = 'KQkq';
        let ep     = '-';

        uciGetArr(tokens, 'fen', 'moves');

        let lo = uciArrLo;
        let hi = uciArrHi;

        if (lo > 0) {
          if (lo <= hi) bd     = tokens[lo]; lo++;
          if (lo <= hi) turn   = tokens[lo]; lo++;
          if (lo <= hi) rights = tokens[lo]; lo++;
          if (lo <= hi) ep     = tokens[lo]; lo++;
        }

        const moves = [];

        uciGetArr(tokens, 'moves', 'fen');

        if (uciArrLo > 0) {
          for (var i=uciArrLo; i <= uciArrHi; i++)
            moves.push(tokens[i]);
        }

        position(bd, turn, rights, ep, moves);

        break;

      }

      case 'go':
      case 'g': {
        // go

        if (ttSize == 1) {
          newGame();
        }

        if (bdB[0] !== EDGE) {
          position('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR','w','KQkq','-',[]);
        }

        initStats();

        let depth     = Math.max(uciGetInt(tokens, 'depth', 0), uciGetInt(tokens, 'd', 0));
        let moveTime  = uciGetInt(tokens, 'movetime', 0);
        let maxNodes  = uciGetInt(tokens, 'nodes', 0);
        let wTime     = uciGetInt(tokens, 'wtime', 0);
        let bTime     = uciGetInt(tokens, 'btime', 0);
        let wInc      = uciGetInt(tokens, 'winc', 0);
        let bInc      = uciGetInt(tokens, 'binc', 0);
        let movesToGo = uciGetInt(tokens, 'movestogo', 0);

        let totTime = 0;
        let movTime = 0;
        let incTime = 0;

        if (depth <= 0)
          depth = MAX_PLY;

        depth = Math.min(depth, MAX_PLY - 1);  // ttDepth is int8 and LMR_LOOKUP has MAX_PLY rows

        if (moveTime > 0)
          statsMoveTime = moveTime;

        if (maxNodes > 0) {
          statsSoftNodes = maxNodes;
          statsHardNodes = maxNodes * NODES_HARD_MULT;
        }

        if (moveTime === 0) {

          if (movesToGo > 0)
            movesToGo += 2;
          else
            movesToGo = 30;

          if (bdTurn === WHITE) {
            totTime = wTime;
            incTime = wInc;
          }
          else {
            totTime = bTime;
            incTime = bInc;
          }

          movTime = myround(totTime / movesToGo) + incTime;
          movTime = Math.min(movTime, totTime / 2);  // a big increment must not allot more than the clock
          movTime = movTime * 0.95;

          if (movTime > 0)
            statsMoveTime = movTime | 0;

          if (statsMoveTime < 1 && (wTime || bTime))
            statsMoveTime = 1;
        }

        // hard limit for a fail low re-search: up to twice the soft limit but never more than half the clock

        statsHardTime = statsMoveTime;

        if (moveTime === 0 && totTime > 0)
          statsHardTime = Math.max(statsMoveTime, Math.min(statsMoveTime * 2, (totTime / 2) | 0));

        if (canYield)
          return go(depth, 1);

        go(depth, 0);

        break;

      }

      case 'ucinewgame':
      case 'u': {
        // ucinewgame

        newGame();

        break;

      }

      case 'setoption':
      case 'o': {
        // setoption

        const opt = uciGetStr(tokens, 'name', '').toLowerCase();

        if (opt == 'hash') {

          const mb = Math.max(uciGetInt(tokens, 'value', ttDefault), 1);

          ttResize(mb);

        }

        else if (opt == 'multipv') {

          multiPV = Math.max(uciGetInt(tokens, 'value', 1), 1);

        }

        break;

      }

      case 'quit':
      case 'q': {
        // quit

        hostExit();

        break;

      }

      case 'stop': {
        // stop

        break;

      }

      case 'uci': {
        // uci

        if (getWeights() === '')
          uciSend('id name Lozza', BUILD, '(dev)');
        else
          uciSend('id name Lozza', BUILD);
        uciSend('id author Colin Jenkins');
        uciSend('option name Hash type spin default', ttDefault, 'min 1 max 1024');
        uciSend('option name MultiPV type spin default 1 min 1 max 500');
        uciSend('uciok');

        break;

      }

      case 'perft': {
        // perft

        uciExec('b');

        const depth1 = uciGetInt(tokens, 'depth', 0);
        const depth2 = uciGetInt(tokens, 'to', depth1);
        const warm = uciGetInt(tokens, 'warm', 0);

        for (let w=0; w < warm; w++) {
          for (let depth=depth1; depth <= depth2; depth++) {
            const nodes = perft(rootNode, depth, bdTurn);
          }
        }

        for (let depth=depth1; depth <= depth2; depth++) {
          const start = now();
          const nodes = perft(rootNode, depth, bdTurn);
          const elapsed = now() - start;
          const nps = nodes / elapsed * 1000 | 0;
          uciSend('depth', depth, 'nodes', nodes, 'time', elapsed, 'nps', nps);
        }

        break;

      }

      case 'eval':
      case 'e': {
        // eval

        const e = netEval(rootNode, bdTurn);

        uciSend(e);

        break;

      }

      case 'board':
      case 'b': {
        // board

        uciSend(formatFen(bdTurn));

        break;

      }

      case 'bench':
      case 'h': {
        // bench

        silentMode = 1;

        const depth = uciGetInt(tokens, 'depth', BENCH_DEPTH);
        const warm  = uciGetInt(tokens, 'warm', 1);

        // warmup

        for (let w=0; w < warm; w++) {

          for (var i=0; i < BENCHFENS.length; i++) {

            const fen = BENCHFENS[i];

            newGame();
            uciExec('position fen ' + fen);
            uciExec('id bench' + i);
            uciExec('go depth ' + depth);

          }

        }

        let nodes = 0;
        let start = now();

        for (let i=0; i < BENCHFENS.length; i++) {

          const fen = BENCHFENS[i];

          if (nodeHost)
            process.stdout.write(i.toString() + '\r');

          newGame();
          uciExec('position fen ' + fen);
          uciExec('id bench' + i);
          uciExec('go depth ' + depth);

          nodes += statsNodes;

        }

        silentMode = 0;

        const elapsed = now() - start;
        const nps = nodes/elapsed * 1000 | 0;

        uciSend('warm', warm, 'depth', depth, 'nodes', nodes, 'time', elapsed, 'nps', nps);

        break;

      }

      case 'qb': {
        // quick bench

        uciExec('bench warm 0');

        break;

      }

      case 'pt': {
        // perft tests

        let n = uciGetInt(tokens, 'n', PERFTFENS.length);

        silentMode = 1;

        const t1 = now();

        let errors = 0;
        let tot    = 0;  // @i64

        for (let i=0; i < n; i++) {

          const p = PERFTFENS[i];

          const fen   = p[0];
          const depth = p[1];
          const moves = p[2];
          const id    = p[3];

          newGame();
          uciExec('position ' + fen);

          const nodes = perft(rootNode, depth, bdTurn);

          tot += nodes;

          const t2     = now();
          const sec    = Math.round((t2-t1)/100)/10;
          const secStr = sec.toString().padStart(6, ' ');

          const diff = nodes - moves;

          let diffStr = '' + diff;

          if (diff) {
            errors += Math.abs(diff);
            diffStr = '\x1b[1m' + diff + '\x1b[0m';
          }

          silentMode = 0;
          uciSend(secStr, id, fen, depth, diffStr, nodes, moves);
          silentMode = 1;
        }

        silentMode = 0;

        const elapsed = now() - t1;
        const nps = tot/elapsed * 1000 | 0;

        uciSend('errors', errors, 'nodes', tot, 'nps', nps);

        break;

      }

      case 'et': {
        // eval tests

        for (let i=0; i < BENCHFENS.length; i++) {

          uciSend();

          const fen = BENCHFENS[i];

          newGame();
          uciExec('position fen ' + fen);
          uciSend(fen, 'fen')
          uciExec('e');

          const flippedFen = flipFen(fen);

          newGame();
          uciExec('position fen ' + flippedFen);
          uciSend(flippedFen, 'flipped fen')
          uciExec('e');

        }

        break;

      }

      case 'net':
      case 'n': {
        // network

        if (getWeights() === '')
          uciSend('weights file', NET_WEIGHTS_FILE);

        uciSend('i_size, h1_size', NET_I_SIZE, NET_H1_SIZE);
        uciSend('qa, qb', NET_QA, NET_QB);
        uciSend('scale', NET_SCALE);

        uciExec('u');
        uciExec('p s');
        uciExec('e');

        break;

      }

      case 'moves':
      case 'm': {
        // moves

        initNode(rootNode);

        const nextTurn = bdTurn ^ COLOR_MASK;

        rootNode.inCheck = isKingAttacked(nextTurn);

        let move = 0;

        cache(rootNode);
        genMoves(rootNode, bdTurn);

        while ((move = getNextMove(rootNode)) !== 0) {
          makeMoveA(rootNode, move);
          if ((move & MOVE_LEGAL_MASK) !== 0 || isKingAttacked(nextTurn) === 0)
            uciSend(formatMove(move));
          unmakeMove(rootNode, move);
          uncacheA(rootNode);
        }

        initNode(rootNode);

        break;

      }

      case 'datagen': {
        // datagen

        if (nodeHost)
          datagen(tokens);

        break;

      }

      default: {
        // ?

        uciSend('unknown command', cmd);

        break;

      }
    }
  }

}

//}}}
//{{{  command queue
// command queue
//
// All incoming commands go through cmdQueue and are run in order by uciDrain.
// While a search is in progress go yields after each rootSearch and
// pollQueue handles stop, isready and quit; everything else waits until
// the search finishes.
//

const cmdQueue = [];

let cmdBusy    = 0;
let stdinEnded = 0;

function uciQueue (commands) {

  const cmdList = commands.split('\n');

  for (let c=0; c < cmdList.length; c++) {
    const cmdStr = cmdList[c].trim();
    if (cmdStr)
      cmdQueue.push(cmdStr);
  }

  if (!cmdBusy)
    uciDrain();

}

async function uciDrain () {

  cmdBusy = 1;

  while (cmdQueue.length)
    await uciExec(cmdQueue.shift(), 1);

  cmdBusy = 0;

  if (stdinEnded)
    hostExit();

}

function pollQueue () {

  for (let c=0; c < cmdQueue.length; c++) {

    const cmd = cmdQueue[c].split(' ')[0];

    if (cmd == 'stop') {  // stop based an idea by @InSys, extended with a command queue
      // anything after the stop runs after bestmove has been sent
      statsTimeOut = 1;
      cmdQueue.splice(c, 1);
      return;
    }

    if (cmd == 'isready' || cmd == 'quit' || cmd == 'q')
      uciExec(cmd);
    else
      continue;

    cmdQueue.splice(c--, 1);

  }

}

// yieldToHost
//
// Must be a macrotask so stdin/onmessage events can run. In a web worker
// setTimeout(0) gets clamped to 4ms when nested, so use a MessageChannel.
// Node and the shell provide setImmediate.
//

const yieldChannel = (nodeHost || shellHost) ? null : new MessageChannel();

let yieldResolve = null;

function yieldToHost () {

  return new Promise(function(resolve) {
    if (nodeHost || shellHost)
      setImmediate(resolve);
    else {
      yieldResolve = resolve;
      yieldChannel.port2.postMessage(0);
    }
  });

}

async function checkStop () {

  await yieldToHost();

  pollQueue();

  return statsTimeOut;

}

//}}}

//{{{  initUci

function initUci () {

  if (nodeHost) {

    // stdin

    process.stdin.setEncoding('utf8');

    let stdinBuf = '';  // partial line carried over between chunks

    process.stdin.on('readable', function() {
      const chunk = process.stdin.read();
      process.stdin.resume();
      if (chunk !== null) {
        stdinBuf += chunk;
        const nl = stdinBuf.lastIndexOf('\n');
        if (nl >= 0) {
          uciQueue(stdinBuf.slice(0, nl));
          stdinBuf = stdinBuf.slice(nl + 1);
        }
      }
    });

    process.stdin.on('end', function() {
      // let any queued commands (inc. a running search) finish first
      stdinEnded = 1;
      if (stdinBuf)
        uciQueue(stdinBuf);
      if (!cmdBusy)
        hostExit();
    });

  }

  else if (shellHost) {

    // standalone binary: the shell delivers stdin a line at a time

    lozzaShell.onLine = function (line) {
      uciQueue(line);
    };

    lozzaShell.onEnd = function () {
      stdinEnded = 1;
      if (!cmdBusy)
        hostExit();
    };

  }

  else {

    // web worker

    onmessage = function(e) {
      uciQueue(e.data);
    };

    yieldChannel.port1.onmessage = function() { yieldResolve(); };

  }

}

//}}}

//}}}
//{{{  datagen
//
// Generate training data in bullet text format: fen | white score | white result.
//
// datagen [games N] [nodes N] [dir D] [book F] [randply N]
//
// Each run writes a new uniquely named file in D, so any number of instances
// can run at once and be stopped and restarted at will. See bin/datagen.sh.
// Node only.
//

const DG_RESIGN_SCORE = 600;  // cp, white relative
const DG_RESIGN_PLIES = 5;    // consecutive plies at or beyond DG_RESIGN_SCORE
const DG_DRAW_SCORE   = 5;    // cp, white relative
const DG_DRAW_PLIES   = 8;    // consecutive plies within DG_DRAW_SCORE
const DG_DRAW_MINPLY  = 80;   // no draw adjudication before this ply
const DG_MAX_PLIES    = 500;  // then adjudicate as a draw
const DG_FLUSH_GAMES  = 10;   // write to disk every n games
const DG_REPORT_GAMES = 100;  // log progress every n games

const DG_STARTPOS = ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR', 'w', 'KQkq', '-'];

//{{{  dgBookFen
//
// Pick a random line from an EPD book by seeking to a random offset and
// taking the first complete line after it, so big books are never read
// into memory. Returns [board, turn, rights, ep] or null.
//

function dgBookFen (book) {

  const buf = Buffer.alloc(4096);
  const off = Math.floor(Math.random() * Math.max(1, book.size - buf.length));
  const n   = fs.readSync(book.fd, buf, 0, buf.length, off);

  const lines = buf.toString('utf8', 0, n).split('\n');

  // the first line is partial unless we started at 0 and the last is probably partial

  for (let i = (off === 0 ? 0 : 1); i < lines.length - 1; i++) {
    const t = lines[i].trim().split(/\s+/);
    if (t.length >= 4)
      return t.slice(0, 4);
  }

  return null;

}

//}}}
//{{{  dgRandomMove
//
// A random legal move string for the side to move, or '' if there are none.
//

function dgRandomMove () {

  const node     = rootNode;
  const turn     = bdTurn;
  const nextTurn = turn ^ COLOR_MASK;
  const legal    = [];

  let move = 0;

  initNode(node);

  node.inCheck = isKingAttacked(nextTurn);

  cache(node);
  genMoves(node, turn);

  while ((move = getNextMove(node)) !== 0) {

    makeMoveA(node, move);

    if ((move & MOVE_LEGAL_MASK) !== 0 || isKingAttacked(nextTurn) === 0)
      legal.push(move);

    unmakeMove(node, move);
    uncacheA(node);

  }

  initNode(node);

  if (legal.length === 0)
    return '';

  return formatMove(legal[Math.floor(Math.random() * legal.length)]);

}

//}}}
//{{{  dgPlayGame
//
// Play one game. Returns {lines: [...], result: '1.0'|'0.5'|'0.0'} or null
// if the game was abandoned (ended during the random move phase).
//

function dgPlayGame (cfg, book) {

  let start = DG_STARTPOS;

  if (book !== null) {
    const t = dgBookFen(book);
    if (t !== null)
      start = t;
  }

  const bd     = start[0];
  const turn   = start[1];
  const rights = start[2];
  const ep     = start[3];
  const moves  = [];

  newGame();
  position(bd, turn, rights, ep, moves);

  //{{{  random moves

  const randPlies = cfg.randply + (Math.random() < 0.5 ? 1 : 0);

  for (let i=0; i < randPlies; i++) {

    const m = dgRandomMove();

    if (m === '')
      return null;

    moves.push(m);
    position(bd, turn, rights, ep, moves);

    if (isDraw())
      return null;

  }

  //}}}
  //{{{  play

  const fens   = [];
  const scores = [];

  let result      = '';
  let resignCount = 0;
  let drawCount   = 0;

  while (true) {

    const stm = bdTurn;
    const ply = moves.length;

    if (isDraw() || ply >= DG_MAX_PLIES) {
      result = '0.5';
      break;
    }

    uciExec('go nodes ' + cfg.nodes);

    // after a fail low statsBestMove is 0, so fall back to the last exact result (as go() does)

    const move  = statsBestMove || (multiPVNum ? multiPVMove[0]  : 0);
    const score = statsBestMove ?  statsBestScore : (multiPVNum ? multiPVScore[0] : 0);

    const inCheck = isKingAttacked(stm ^ COLOR_MASK) !== 0;

    if (move === 0) {
      // no legal moves
      if (inCheck)
        result = (stm === WHITE) ? '0.0' : '1.0';
      else
        result = '0.5';
      break;
    }

    const wScore = (stm === WHITE) ? score : -score;
    const noisy  = (move & (MOVE_NOISY_MASK | MOVE_PROMOTE_MASK)) !== 0;

    if (!inCheck && !noisy && rootNumLegal > 1 && Math.abs(score) < MINMATE) {  // forced moves stop at depth 1 so their score is poor
      fens.push(formatFen(stm));
      scores.push(wScore);
    }

    //{{{  adjudicate

    if (wScore >= MINMATE) {
      result = '1.0';
      break;
    }

    if (wScore <= -MINMATE) {
      result = '0.0';
      break;
    }

    if (Math.abs(wScore) >= DG_RESIGN_SCORE)
      resignCount++;
    else
      resignCount = 0;

    if (resignCount >= DG_RESIGN_PLIES) {
      result = (wScore > 0) ? '1.0' : '0.0';
      break;
    }

    if (ply >= DG_DRAW_MINPLY && Math.abs(wScore) <= DG_DRAW_SCORE)
      drawCount++;
    else
      drawCount = 0;

    if (drawCount >= DG_DRAW_PLIES) {
      result = '0.5';
      break;
    }

    //}}}

    moves.push(formatMove(move));
    position(bd, turn, rights, ep, moves);

  }

  //}}}

  const lines = [];

  for (let i=0; i < fens.length; i++)
    lines.push(fens[i] + ' | ' + scores[i] + ' | ' + result);

  return {lines: lines, result: result};

}

//}}}
//{{{  datagen

function datagen (tokens) {

  if (!nodeHost) {
    uciSend('datagen needs node');
    return;
  }

  const cfg = {
    games:   uciGetInt(tokens, 'games',   1000),
    nodes:   uciGetInt(tokens, 'nodes',   5000),
    randply: uciGetInt(tokens, 'randply', 8),
    dir:     uciGetStr(tokens, 'dir',     'data'),
    book:    uciGetStr(tokens, 'book',    ''),
  };

  let book = null;

  if (cfg.book !== '') {
    const fd = fs.openSync(cfg.book, 'r');
    book = {fd: fd, size: fs.fstatSync(fd).size};
  }

  fs.mkdirSync(cfg.dir, {recursive: true});

  const fileName = cfg.dir + '/dg_' + BUILD + '_' + cfg.nodes + 'n_' + process.pid + '_' + Math.trunc(Math.random() * 1000000000) + '.txt';

  fs.writeFileSync(fileName, '');

  console.log('datagen', fileName, JSON.stringify(cfg));

  const results = {'1.0': 0, '0.5': 0, '0.0': 0};

  let buf        = '';
  let totalFens  = 0;
  let totalGames = 0;
  let abandoned  = 0;
  let t          = now();
  let fensSince  = 0;

  silentMode = 1;

  for (let g=1; g <= cfg.games; g++) {

    const game = dgPlayGame(cfg, book);

    if (game === null) {
      abandoned++;
    }
    else {
      totalGames++;
      totalFens += game.lines.length;
      fensSince += game.lines.length;
      results[game.result]++;
      if (game.lines.length)
        buf += game.lines.join('\n') + '\n';
    }

    if ((g % DG_FLUSH_GAMES) === 0 && buf.length) {
      fs.appendFileSync(fileName, buf);
      buf = '';
    }

    if ((g % DG_REPORT_GAMES) === 0) {
      const secs = Math.max(1, now() - t) / 1000;
      console.log(fileName, 'games', totalGames, 'fens', totalFens, 'fens/sec', (fensSince / secs) | 0, 'wdl', results['1.0'], results['0.5'], results['0.0'], 'abandoned', abandoned);
      t = now();
      fensSince = 0;
    }

  }

  if (buf.length)
    fs.appendFileSync(fileName, buf);

  if (book !== null)
    fs.closeSync(book.fd);

  silentMode = 0;

  console.log('done', fileName, 'games', totalGames, 'fens', totalFens, 'wdl', results['1.0'], results['0.5'], results['0.0'], 'abandoned', abandoned);

}

//}}}

//}}}
//{{{  init

function initOnce () {

  initPrng();
  initNet();
  initBoard();
  initNodes();
  initSearch();
  initUci();

}

initOnce();

// command line arguments are commands, e.g. node lozza.js "go depth 10" q

const argv = nodeHost ? process.argv.slice(2) : (shellHost ? lozzaShell.argv : []);

for (let i=0; i < argv.length; i++)
  uciExec(argv[i]);

//}}}
//{{{  weights

function getWeights() {
  return 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAsABwAEAAUAAQAQAAcADgD7////AAD3/wgAAQAEAP//CAAIAAoABwAIABEABAAXABEACQACAP//+/8RAAoAEgD4/wAABwD3/wAABQAKAAMA/f8kAP//BABz/woABwD4/yQAAwAAALX/9f8AAAcA/v/n/0MAw//Z//3/BgASAOz/BwAGALL/DgD9/xsABAD2/wsA+v///wUADQACAAEACwDM////rv4EAJ3//f8FAMz/+v8f/xMAAwALAPb/+//5/4n/AwAWAAUA9P8LAAYACgADAP//BAAHACEACAAAAN3//f8EAAQA/P8LAAEA9v8PAAEABgATAAoAAwAJAAoAAgAGAP//7v8IAAAABQAAABAAFAADAAcACwD+/yAAGwAAABMABwD8/woABQACAOT/UgAGABkACQD///7/AQD//ysACQATAAoA//8DAP7/5/8UAAUA+P8CAAUAOQD5/wMA7f///w4AJwAFAAIAEQAUAAIABwAGAAEADQAFAPv//v8JAPD/kv/s/wcA/f8JAP3/BAAQAAYAAwAIAAMACQAQAOj/BwAMAAcAAAD7/w8ADwANAAAA7/8IAAgA/f/9/wkAHgD9/xQAKACQ//3/CAAGAAsA/v/8/+//CQD4/wYAAgD4//3/2/8PAP3//P8KAAoAAgD8/wAACAACAAcABQACAPj/CQAMAAIA8v8IAP3//f8LAAYA/P////j/CAD+//7/+P8HAPX/+f8BAAQAFgADABkACAAGAAEA+//5/xgACQAaAPr//f/4//f////9/wMABAABABwACADx//r/CAAFAPv/vP8IAPz/p//7/wMACAD9/97/SQACANL/+v8EABIA9////wIA5v4TAAAA1f8MABwACwD0/wEABwAOAAAA/f8EAM3/AAC0/v7/pP/6/wMAyP83/7X/+v8CAAkA+f8HAPf//f/9/wYADgDv/wwABAAfAOv/9P8GAP7/8f8rAAAAIwAEAB8A9////wwAAgDz/wUAAwANABMACQAGAGEABAD3//7//f8dAB4A/f8FAAAADQAXAPv//f////7/CAAiAPj/DQAGAPr/BgDp/wUA8/9XAAcAGAAHAPf//v8AAP7/3v8PABgACgD4/xMA8//j/+n//f/x/wUADwBIAPj/AAD2/wMADAAcAAIA/v/5//j/AQABABkAAwDH/wQA8//4/wIABgCV/+X/BADs//7/6v/+/w4AAwD//wIAAAAFAAwA4v8FABAABwD///b/BAAJABcA+//5/wsABQD7//v/CAD3/+f/BAB0AKv/8/8CAAIABgANAPv/8P8DAPL/AQD6//L/FQDV/w8A/v/9/w4ABQADAP3///8JAPj/BwAEAO7/+v8HABAA///5////4//+/woA4//3/6kA9v8EAPz////9/wYA4P/4/wQABwAKAP//EwAIAAEA/f/9//r/GgAGABoA8P8MAO7/+P/7//v/+P8CAPz/IwANAPr/+P8HAP///////wkA+v+d//D/8/8KAP3/1f9GAN//BAD6/wUA+P/u/wMAAgC9/xAA6v8GAAsA8v8FAPT//v8EAPv/+/////b/0P/h/4v+9/8BAPr/AADb/3r+ov8DAPr/BQD1/wQA9f8AAPf/+v8JAPr/DQDm/xkA+f/+////AQAGAAsA/f/j//j//P8PAP7/DQAAAPL/HgAAAAIADAALAAIAn/8FAPb////w/zf/BQD8//7/AAD5/xQAAQADAPz/+P+a/xQA+P/B/wIA9f/+/yAABAD0/1QACgAXAAkA+/8DAPv//P8JAA8AFwAIAAIA///w/wYA+//8//L/6P/z/0IA+v/6//f/AQD4/xUAAgAAABkA7v/3/wIABwAUAEUABADu//n/AAD4/4r/5f8CAAAACAD7//n/CgABAPX/AAD6//b/GQDh/wUACwADAP7/9v8CAAcAEADp//v/DQDw//f/AAAQAAUA+f/8/wkAz//2/wwA//8PABgA/v/0/y/////+//3/8f/i/+j/DAAAAPP/CQAEAHAA+v//////DwAGAAAA4f8DAAYA/P/9//P/9v+4/wgAFAAEAPH//P/o/wUA+f8AAPT/GQALAAIABgBG/wgAAQAMAAUA7/8EAPb/7f8TAAYAFgDz/wsABQD4/wIA/f/1/wwA8f8UAP//BwD8/wIA/P/5//X/CgD+/67/7v/v/wsA9//U/0cAAQAhAPj/BwDF//T/AgD7/wsAFwD+//X/CAABAAcA8f8gAPv////z////9v/N/wQA+/7z/wAABwAJAP7/Xv+q//n/+//4//7/AQD4/wUA+//r/wkAAAAHAFUABAAIAPb/AQAlAAMAeADw//v/9/8DAOr/+P////T/+P/w//7/BADx//3/AwAVAP7/9//8//z/HgAPAAMABQD4/+P/FQADAPf//f/9/w8AFAD6/1z////o/3L/6v8AAAEAVwAUABYA4P/7/wsA/f/0//r/JAATAAQAAADD//n/EQACAPz/9/8mAAoASAD6/wEA8P///wcA7v8FAP3//f/1/wsACgAYABIA0P/7/93/+v/9//v/lv/y/wgA+P9V/ub////3/wEA7P/0/wEACQAXAOP/BQDx/wcA/P/z//j/DQD4/wgADwAQAAgABAD2//7/AAD4//7/FADb//L/FAAAAPn/HAD6/+n/JAD6/+7//v/t/wIAFgD9//z/AAATAAIABAD2//3/KwD9/wYA///3/wgAAQAjAPX/+v/1/1b/CQAYAPD//P8WAAAAAwD4/wYA+v8UAPn/7/8GADYADQABAPn/BgD///T/+v/6/wEAhP8YAPn/FwAQAPn/+P////z/+P/+/xcA+f/z////BAD5//P/BgAOAP7/3v8IAPv/8f/4//j/SwABABQA9/8DAPH/6/8FAPX/EAAYAOf/+/8OAAQA6P/0//r/9/////v/AQDg/9H/4P/z/u3//P8dAA0ADwD2/4//+//4//v/5//+/+b////2//r/DwAAAA0A2P/h/wIA9v/1/+z/CwAQAPL/AQD1/woA/f8HAPz/9v/y//X/8P8JAMr/+f8FAPz/df/7//n/8P/7/wEA9//r//j/1/8PAP3//f/t//X/CQAYAPj/yf/6//7///8NAAAA+P9cAPf/EwAeAPj/CAD8/+j/CAAGAPv/CwD2//j//f8QAP7/+f///93/BABKAPb/6f/x//r/7//m/8j/AQAMAAsA5P8SABQABAARAAIA6//4/wYA+f/G/+f//f/+/xMA//8MAOj/6v/k//f//f/0/xMA4P8HAMr/BwD7/+j//f8QABAA//8PAAoA1/8QAAEAEAAJAPz//v/w/9v//f8WAO3/AwAZAPL/7/9V//f//f/y//f/CgAjAAoA/f/z/xMA/f8AAO3/+v8LAAkAAAACAAwACgD///f+8f/8//v/X//x/xMABAAAAPL/8v/t/wYA///3//7/DQD0/w4ANv8LAP3/nf8FAPH/+P/2//b/4/8qACEA+P8CAAwA+f8DAAIA+P8LAO7/GwD9//v/BgD0/wYA/P///xUA/P8BAPH/BwB2//j/KgBRAP//DgD4/wwAAgDz/wMABQAJAAwA/v/7/woABADq//H/+f///wEA9//+/wIAy/8TANj+HgD//xoAEwAPAP3/l//6//T/FgDm//7//P8EAP//DAAFAAAAIQABAMn//f/2/wAAGQAKABEA+f8EAPj/AgD4//n/DADy//z/7//0/xYA9f/B////AAD///3/HwD6/w0A/P///xUA+P/c/wUACQD7/+7/9v81ABUABAAQAPP/4f8LAAIA+P8IAF0AFAASAOf/+P8HAPj//P8EAO3/6//a////9P8KAAwAAwD9/+//AQDh/08A9v8PAPb/AAAMAPD/Kv/u/wsA/f/FAPP/DwADAAYA5P/n//v/BgD+/9H/DQD9////+f8CABQA4/8NAOv/ef8AAAQAFQDg/xQAzv8EAOX/8//8/wkABAACABMACQDw/x8A//8RAAoA+v////f/zP/3/5//EQDN/xEA9//y/wEA/P/0/6MA/f8BACcAEQDz/+z/EgDt////5v///w0AAAAFAP7/BgDw/wUAIADh//v/8f9u//D/x/8DAAUA8P/2/wgAEwD7/wEACgAOAOH/EwAGAAcA//+e/wcAAQD6//H/+f/Y/4P/HAD+/wQADQD4/wIA///4/wUAAwAhAPz/9f8KAAMALwD1/wQAEQB7/wcA4/8RAPT/+P87AFMAAAASAPT/Zv8CAOv/BwD9/wcAAwD4//7/AgAHAOb/8P////7/BgD6/xsABwDN/xgA3/4VAPz/IgARAA0AAACm//z/5v/n//P/+//4/wQABAAYAAMAAwAmAAUAzf8DAAMA9v/6/woABAD7/wUA9v8FAP///v8NAPX/FQDy//n/JQAXANL/BgAOAAIA/P/q//v/EQACAPj////4/wEA8v8BAPj/8P/1/z8AGwD3/xIA9/8OAAcABQADAP//YACz/xYA/f/6/w4A/f8BAAoA3P/2/9L////3/wwA+P8CAAAA+P/+/xQASwD0/ykA8f/9/+v/7//P/wUAEQACAPL/FQAOAAgAAwAZAPP/x/8EAP//1v8oAN3/AQD+/wYAGAAEAGL/7/8OAP//BAANAN7/2P/p/+n//f/9//j/BwAUAAcAFwDQ//X/NQD9/xMACwD6//7/9v/Y////4//7//b/EQAJAPP//v/9//D//v8KAAIAKAAPAP3/8/8GAAcAAwD9/wMACAACAOH/EQANAAYAFAD3////+//7/wEABADr/wIACQD///f/AwAKAP7/+/8IAAwA/f8UAAgACQAJAIr/CAAIAAQA+//5//L/BQAQAP//EAAFAPj/AwACAAAABgD8/xsA+/8DAAMABgArAP//CgAQAEX/8/8BAAwACQACACMAQQAAAA0AAAAIAAkA9/8HAAAACwDe//7///8AAAgACQD5/wEABQAIAP//gwAIANH//v/c/hYAAgAYABcACgAIAO7+AgD8/xEA///5//z/AgAFAAoA9////yEACQDM/wUAAQD7/wMABQACAPn/CAD7/wkABwD6/w4A/P8bAPz//f8hABYAyv8BAAYAAAD8/wYA/P8JAAcAAAACAPv/DwDG////+//4//v/LgAhAP3/DwD//+z/CwAJABAA//9QAA0AIQAGAAMABQAAAP3/CgD3/wgAtP/+//f/CAD7/wIA/v/2//7/3v9AAMv/LwDl//j/FAD4/wIA/P8LAAcADwAGAAQABgAFAOL/AQAEAAgA///X/xoAJQAAAAgABgANAAoADwD9/wkAAwAJABIA5v8cAAUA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AAD6/wQAq//6/wcA+//7//3/9v/+//v/+/8LAP3/BQBUAP//DQDz//z/+/8EANj//v8AAPH/GADs/zsA+P/2//j/IgDu/wcA7v8FAA0A///5//X//v/u/yIA+P/6//b/9f/X/xIA+//2////+P8AABoA8v+E/wEA8f97/zn/BAABAFMADwAQADj//v8WAPr/+f8EACAADwAIAP//+P8BABQAAwD3//L/GQD2/0QA+P/8//j/+P/q/+//AQD7////AQACAAMAFgA0AAQAAADo//T/+//z/7b/9f/+//f/gv75//7/BgDv/+3/9v8IABcAGQDh/wQA7P8CAPD/8v/1/wAA7P/+/xAADAAGAAAA+v8fAAQA+P/3//f/5v/x/wEAAAAOABgA/f/3/yoA6//y//T/8//y/xoA+v/9/wMAEQD//wMA8//+/xoApv8DAP7/+f/6//T/KADy//X/9f8WAPr/DgD2/+z/+v/1//X/+P8DAPj/AgALAAEAAQBUAAQAAQD6/wMAEADy//X/9v8GAAUAGgD7/wgADwD6/+3/+v/z/wIABwAeAAUAAAD8/wkAAgD1/wEAEwABAOT/AgD6//T/+/8AAEsA/v8VAPX/BgABAPT/CAD5/woAEQDc/wEADgAAAAIA8v/5/wUA/v/2//X/BADR/wkA1v7v/wAACgAEAAoA/P+b//j/+v8FAOv/+//q/wAA6/8QAA8A//8MAHP/5f8EAOj/+/+rAAMAAgD2/wEA8v8CAOz/DAD5//X/6/8GAPn/GADo//3//v/z/37/9//5//T/CAD3//T/YP8AAMf/DwD9//r/8//y/xQAHQD0//7/AADs//T/BgAHAPz/WAAUABUAHwDz/xEA+P/t/wIA3f8HAAAABgAG/woADwD8//v/9v93/wcARwD9//L/8v/z/wUA7v/1/wAACQAOANr/AQASABQAAQD+//P/9v8AAPH/1P/s/wgA/P+r//j/CwC3/wEA7v+p//3/7f8XAOT/BgCl/wUA+//l//7/BwD1//f/DgAOANP/BwD+/xMACwD0//j//f/X//v//f98//7/EgD6//T/BgD5//f/4//6/wUAIwADAPP//f8VAAUAAADs//r/DgAIAAMAAQAHAPn/4v9N//D/+//k/xwA8f8FAAUACAD9/+r/AAD///b/7f8KAAcAAwACAAAABAD4/5P/9v/t//7/8v/x/+r/WwAaAPj/EAAQAPn/ewAAAPT/BwDb/xgA9v/4//7//P8CAMv/AgAVAAUAAwDu/woAsf/6/xMATAAAAAwA+P/1/wsA7v8EAPr/CwAIAPz///8FAAcAs//v//7///8GAPX/AgAIAND/EADT/vz//v8fAA0ADQD8/6L//P/y////5v/2//b/AAANAB4A/P8BACMABgDL/wIA7P8AAP//BwD///j/AgD0/wcA/v88APr/9v/z////6/8gAPX/vf///wQA/f/8//X/8f8HAP7/+f8CAPX/1/8IAAwA///7//D/JwAWAPb/DAD7/9//BAAHAP//AgBZALr/EABI//j/DwD0//f/BgDi//z/rv/5//H/DwAHAAAA/v/z/wAA/f9FAPj/9//2//n/7v/1/0n/8P8OAAIAJABVABMACAAAAHX/7//+//3/9//X/woA///7//b/AgAUAAEAav/t/wIA+/8KABsA4v8EALf/BQDm//X/+/8CAOz/BgAQAP//+P8iAP3/FAAIAPX/AQD+/9H/9v/7/xgA+P8NAAgA9v/9//j/9v/+//7//f8kABEA7f/f/wUA7/8AAPb/4f8IAAQABQC0/wsA7f/w/ykA2//4//7/IADr/9j/AQAHAPz/9/+c/wcABAD1//D/DQAKAAkAAgAEAPz/lf8EAP///P/u//j/8v8IAB0A+/8MAAgA+P/4/wcA9v8CABkAHAD9//T/AAABAAQA/v8EABMADQARAPv/FwDx//z/MgBOAP3/EgDw/4X/BgD0/wQA+/8JAAUA+v8BAP3/BwAAAO3/AAAFAAgA9v/j/wIA0f/9/7P+EAD//xYAEQAOAP//qv/+//f//f71//j/+/8EAP7/DgALAP//MQAHAMn/AAAKAPP/+v8GAAcA8/8FAPP/CQADAAIADwD4/xMA9//x/yoACgDH//7/CgACAPz/nAD4/w8ABAABAAUA+P/4//b/AgD6//H/+P85ACIA9f8OAPn/+f8JAAYA5P/7/1sA/f8XAAEA8f8LAPn/BgAIAPX///+S/wAA9P8QAPv/AQACAPT/AgDS/0YA+f8IAPX/9f8QAPP/8v8BAAkABADp/wAACAAKAAUAIADp/4//AAD7/9n/KQBL//z/AwALAB0ACgAMAPb/CwD+/wYAFADg/zz/2v/R//v/+f/1////DgADABYAsv/7/zEA/f8YAAoA8//8//f/2f/5/6D/c//l/xAADgD2/wMA9v/2/wUADAD8/ykADgD0//T/EAAOAAEABAANAAoABgDb/xkABQDs/wQA8f8JAP3/AgAdAPz/+////wUA///7/wkACgADAOn/DwAMABYAFwAFAAoABQCT/wMABAACAPj/+//8/wQAFAD//w0ABQD4/wUA/P/7/wMA+P8fAP3/AAABAAEADAD8/wYAEAAIAAIAAgAKAAkA/v8eAEMA//8OAP7/BAAHAPP/BwD+/wsA6P/+/wEA/v8GAAYA9/8BAP7/BgD+/5wABQDT/xAAyv4aAAEAGgAVAAkACADo/gAAAAACAPX/+P/z/wEACAAWAPH/AQAqAAQA0/8DAP7/+f8GAAMAAwD5/wYA+f8IAAIA/P8PAP7/FQD9//v/LAAQAMX///8GAAEA+v/z//r/CQAEAAMABQD8/w0AxP8BAPz//P/5/zcAHQD5/w8A/f/u/woACAAeAPz/UQD0/xkABgAEAAUA/f/0/wcA9v8CAJ///f/7/wcA/v8AAAAA9//+/wsAQgCz/yEA7P/2/wUA9v8DAPv/CwADAAUABgAGAAMAAgA4/wQABwAFAPn/3f8QACUA//8EAAMABQALAAQA///+/wEACQARAOb/EQAGAK//+//4//f/AQD8/wkAEAC1//3/KAABAAsABQD3////AgDg//z/DwAOABoAAAAgAPX/AgD4//7///8MAAEAKgAOAOT/8f8BAOX/BgD1/zH/AwAJAOb/Z/8DAO//CwADAAUADgACAA0A/v8NAA0AAQAKAPb/BgACAAEA+f8HAAoACgACAAYAuwAFABcACwAGAAQA+//8/xcACQAZAPH/CAD1//j//f8DAA8AAgD8/yMABgD9/w7/BgAIAPj/QAABAAMAXf/x/wkABAD8/wUARAAIAPT/9/8AABIA6v8DAAYAAwALAP/////5/2L/CQD0//3/BQACAP///f8IAM7/CgCl/v7/BQDl//3/zv8MAOz+BgABAAYA9f/w//j/rf///xYABAD1/wcABwDg/xAA9f8IAAIAPwAEAPz/BwD9/5//CgD7/wQABADu/xEAAQAIABEABQD//wwABwD//wQA+v/s/wkA/v8BAPz/DAAOAAEA//8GAP7/GwAnAP3/EgAFAPH/BQAIAAEA+/9XAAUACgAIAPz/AAAAAP7/ugABABYACgD+//7/AgDn/wgAAgD2//v/DAA9APn////q/wAACQAQAAQA//8YABMA//8EAA4AAwAFAAMA8//+/wkA7/98/+//BQAHAAcAAwAAAA4ABgADAAcA+/8KAAkA5f8DAAcABwD+//j/CgAOAPb/BQC7/woAAgDy//v/BgARAPz/SwAeAFL//f8EAAcACQD///j/9P8DAAgABgACAPj/AgDw/xUA+f8BAAAABwAGAPz//v8HAAkABwAIAAQA7/8LAAcABAD2/w4ADAD5/w8A/v8CAAsA9P8JAAAAAgD5/wkAAgAGAAIABwD+/wIAFwAIAA0ACQD3//T/DwAIAB0A+v8OAMX/+f/+//7//P8BAP3/GwD3/wMA6v8NAAUA/v8Y/wgA//9v//n/BwAGAP3/7/9NALX/6f/0/wQAGAD1/xMACAD//w8ABgAWAAEAQgALAO3/AgAIAA8A/v/9//z/zv8PAKn+BAACAOT/+f+k/wwAj/+ZAPX/AgDz//z/+f/w/wgAHQAEAPT/AwAPAB0Ag/8CAAYAAgDS//z/CgBkAP7/EACC//r/BwD+//f/HgDv/wYACAAHACwADgAGAO3/BAAEABwAFgD8////AQADAA0A+v/f/wQA/f8tACgAAAARAAkA/P8DAAsA//8bAGIACQARAAsA+f8KAPv/CQD4/w4AFwAIAAAADAACAPD/CgD3//j/9P8JAEQA9/8GAPP/AAAEAAUABQD+/yEAEgABAAMAEQAJAAkAAwDq//r/AQAFAI//4v8IAOX/DgDx/wAAEgAGAAIA+f8FABAADwDg/wIAEAAFAPv/8//t/w8AFwAIANj/CwAIAO7/9/8nAP7/4/+k/zAAkP/5/wgACAAIAAQA+v/z////EQAHAAIA+P8AAPX/AgD4//3/DwAIAAUA9v///wgACgAHAAcACADu/wQADgAAAPj/AwAFAPb/DQDy/v3/AwALAAUAAgABAPb/CAAGAP7//v8JAAEA/f8VAP3/CQD9//f/FgAQAAYAHADy/xQAl//9//n/+f8GAAIA+/8cABoACgDx//r/AgAJAAoACwAAAGH/8f/y/wYA+v/X/0UABAD5//b/AwAPAOP/+/8FABgAEwAj/w0ABQCJ/wgA8P/w/woA9P/4////vv/O/wYA1v71/wEA6P/3/8r/4v98/wUA6P8AAPX/AQDr/wYAz/8YAAYA9/8FABMAHAAMAAMACAABAAcADgAEAAQA8/+1/yIABAADAAIA8f9NAN7/AgD//wUAuAAGAAQA9P8EAP3/k//9//v/AwD+//b/CgAKAPn/3//6/77/HwDv/wYACQD3//j/UQADAAUAWAAMAA4ABgD6/xQA+v/9/wQAHQAXAAUABAD+////CAD4//v/5v8IAAAAPQD6/wMA8v/5//b/BQAFAP//EgCO//7/AAARAC4AAQADAOn/+//9//j/jP/o/wYAAwAIAA4A9/8UAPL/+v/+/ykAGf8RAOH///8GAAIA/v/z/+7/AwD0/17/2P8JADb/9P/9/xkABwD7//H/CgDU//P/BgAFAA4ADwD6//j//v8JAAsA/v/2/w8ADwDZ//j/7f8EAAcA///0/wEA9v+l/wgAAwDw//X/BAAIAP//8//3/woA+f8MAP3/zP/3/9T/9/8FAAQA9f/z/woACAD///3/AQD6/wcAAQAe/wcA6P/t/w4A+f8aAPP/BADt//z/BQD+/+v/DwAFABkA7P/1////rgABAPH//f8OAAIAr//w/+3/AgADAO//RwD1/wgA+P/9/4H/+P8PAAoADQAaAAcABQAGAAsACgDv/ywA3/8MAO//+v8DAM7/CQDB/vD/AQD2/wAA9f/l/3f/+//s/wQA9////xIAAwAZABIACwD+/wQAcAD+/xAA8v8DAAkAAADz/w4ABwDx/wsAfv/+/9n/9f/5/yYA5P8JAPX/BQAtAAYA9//r//7//f8iAPD/AAD8//v+5v8LAB8A+/8IAPX/PQAgAPn/9P8JAO7/m/8IAAQA/v9XAA8ADwAGAPn/GQD3/wMABADU/xcABwD+/wsABQATAAgA+//3/6z/CABFAPz/+//3//b////0/woA+P8MAAkAAAAFAA4AjAAFAAEA4P/3//7//v+6//v/DwD1/zUA7v/7/xQA+f/2/8L/BQA8ABAA4P8CAO7/AwD3//H/8v8EAOr/AgAFAAUAHwD5/wYALAAGAPX/9/8GANr/8f8FAAoABAAOAAAA9f/t//T/+P/5//T/8/8VAOH/+f/8/xoACQAAAAgAAQApAAYABQAFAPT//P/7/y4A+v/6//L/CwAAAAkABQAKAPv/ugAAAAgA7f8EAPz/CQAYAAQAAAADAP7/9v/y/zEA8//3/wgACQDz/xsA/P8MAAoA/f/2//T/+P8dAAIAGQAHAAEA9v/+/wIAnv8LABYAAgDg//b/5P/4//v/AABLAPz/EQDt/wAADQDn/wMA7f8NAB4ALP8IAAMACgABAPH/7/8TAAgA9//7/wwAz/8LANT+6f8DAAcACwAJAAMAev8BAPT/BwDk//j/9//+/83/FwAPAAQACgANAOT/DADt/wIABwAFAA0AAwADAPn/BwAFAD4A2P/2/+b/HADu/wAA+v/9//z/AACh//f//v/s//j/BwADAAUABADY/xAA5/78/wYA8v8RAB0A7f8FAAIA+P/1/w0ABQDz/1wADQAMAFsA+v8WAPb/+v8OALP/EAD///P//P8UABQA/P/8//j/CwD6/0oA/f/7//j/+P/0//D/BwANABQADwDz/wEAEQAzAAYABgDx//z//v/1/9n/4P8GAAAAAQALAAgAbf+n//T/AAAEABP/EwDh/wQAx/8CAOT/6P/+//3/8P+w/woA/f8j/xAAAQASAAkA8////wAA1f/z/wUA/f8LABEADgD4////+P8LAPr/+P8JABsA6P/3/+7/EAALAAYA3P/4/+z/DAAFAPz/AQDt//z/qP/9//n/BwAPAPr/9f///xMA/f/R/53//v/4/gsAqv8HAC0AAAABAAQA/f+K/wIAJ/8DAPL/6v/7//P/GwD9/wwACgD8/wsA+f/0/wkA7P4VAAAACwD5/wYA///3/wcAGAADAAQA6v8KANH/AAAeAEkA/v8PAPH/8P8SAPr/AgALAAkAAAD//wMA+f8HAHj/7v8BANn/CgD2//3/AQDL/w4AvP4BAAEAEgAmAAoABABj/wEA8v/9/97/+f8PAAEADAAXAOj/BgAoAAUA0v8FAPL/9f8QAAUA+//9/wwA9P8MAAMA/f/C//b/7f8EAPD/9f/7/7//AgAEAP3/+v/w//T/BQAFAA0A/P8AAOT/BQBGAPz////z/zQAHgDp/wwAAADV/wkABgAYAPn/WAADAAwAEQDs/wsA+/8GAAcA7P8FAAYA+f9k/xsADwD+/wAA8f/8/+//RQD5//f//P/6/wsA9//y/+P//f8HAAwA9v8DAA0ABQAAAOn/AwD6//b/2P8BAAIA/P8HAAgAFgAQAAgA7/8EAP//CgAZAOH/CQCj//v/5v/x//3/+v/r/wwACwD6/wIAIgD//xgACgDy/wIAAQDZ//j/8P/K//H/EAD7//b//f/0/+z/AgD7//7/IQAEAOD/9/8aAG3/BwCuAAIAOwAJAAQA/f8JAP7/9P8gAMD//P8JAA0A7//t//3/BwD9/xEABgD///b/HP///wgAKwALAAEABQD4/5D/+P8IAAMA6//1////BAAcAP//EwADAPj/AQAIAPX/AwADABoA/P/x//f/CQALAAAACQASAAUADgD1/wwA/f/8/0QATgD8/w8A+f/A/wsA5v8DAPX/DQDv/wQABADv/woADwDo/wEADAANAPr/4P8JAM3/DwDC/v//AQAhADMACwALAJz/AQDz//H/5f/2/+r/BAAFABIA6//+/0cABgDN/wQABQDy/w4AAwABAPr/BgD2/wwACAAGAP//+f/+//f/8P/5/wgA1f/4/wsACQD8/wUA9/8DAAkA//8AAPr/9P/g/+///v/9//b/RAAhAAkADAD9//n/CAAMAOP/9f9fAP3/CgALAOr/DgD0/wsABgD8/wcATAD+//z/CgD9//r/AwD4/wQACQBJAAIACQD7//T/+f/+/wwADwAMAAQA+/8PAAoACAAGADsA9f/p/vf/+f/U//n/EAD7/wUACAAcABEACgD//wgA+/8RAAwA4P8JAOn/8f8FAPf/AgD3/xQADAANANf/BwA+APv/GgAIAPf//f///9r/+P/y//z/7f8RAF8A9/8IAPr/AAD8/wgAAQApAA0AAwDn/wYAPwAFANf/EwAGAAsA/f/A//7/5/8CAPb/JwD9//n/CQD4/wIAAAAFAAEA9/8GAAYACAAnAPv/CgAfAGgABQAIAAMAj/8HAAoABwDw//v/BwABABcA//8KAAEA+f/7//f//v8FABAAGAD8//7/+/8BAA8A/v8HAA8A/P8KAPv/BwAHAPv/DgBEAP3/DQD//wYACAD5/wUACQANAOD/+/8AAPH/BgAKAPL/AAACAAkA/f+G/wQA1P8TALH+CAACABwAGQAGAAgA6P4CAPf/BwDw//j/+f8CAAYAEgDR/wIAPAAHAOT/BAAEAOf/CAACAP//9v8EAPn/CwAGAP3/EAD6/xIA+v/8/xIAEgDC//z/BAACAPv/IwD4/wQABwASAP3//v8DALb//v/6/+3//f87ACYA//8MAP//9v8IAAgAGf/6/1IA//8RAAcA//8EAPr/9v8IAPn/BwD+////AwAAAAIA//8DAAEAAgDn/0AAkf8TAOz/9/8FAPr////7/wYABQADAAcAAQABAAMADQABAP7/AAD5/9X/AABoAP//BwADAAQACwAFAAAABgD//wYACgDo/wIACAD7/wAA9P/x//b/9P8FAAwA3f8AACYA//8PAAQA/P///wEA4P/8/+D/EwANAAIABAD3/wQA+/8CAAMADgD//ykACABi/+b/DgDt/gQABAAGAAYACQDs/xEAAgDy/wwA/f8GABgA//8NAPz/EAAQAAIA///9/wUACQABAPn/BgAOABIABwADAOwACgAZAAkACAAEAPz///8bAAoAHAD9/xEA8//3/wAACADu/wQA/P8YAAUA9f8P/wMACgDz/zUABgAGAFz/8f8NAP7/AAAZAEkABQD8//n///8PAPD//v8IAAEADAD+/4r/+f8RAAgA9v8AAAYAm/8CAP3/CwDQ/wkArv74/woA3P/+/+b/CwA3/y0AAQAGAP3/cgD6/8b/BAAdAAAA9f8EAAQA+/8SAPr/CwD9/34A//8MAA4ACgAJAAsA+/8BAAoA7v8KAPH/AwATAP//+P8FAAYAlP8DAO7/9P8OAP7/AQD+/wUACQD//z4A8v/9/2MANQD9/w0ABADu/wUABwABAAQAXgADAPz/BQD+/wAAAwADABMA+v8YAAgAAwD//wYA7/8IAAEAAAD+/w0AKgD7/wIAzv8CAAsAAwADAAAABgAOAP3/AwACAP//BQADAPv//v8SAO//pf/t/wMAGQAIAAoABAALAAcABAAGAP3/CgAEAOX/BAAFAAYA/P/7//7/EgDr/wwAjv8GAAIA7v8BABEAAQACACcADAA///7/AQACAAgABQD9//P/AgDi/wQAAAD6//r/AAAQAPf/CAD+/wUACAACAAAACQAKAAQABwAHAPX/DAADAAMACwAOAA8A/f8QAAsAAQABAP3/BwAHAAIA/P8OAAUACwAJAAcAzv8HABcACAAJAA8A+/8HABgABwAgAOj/CAC1//f/+v///w8ABgD//yIABAARAAsACAAIAAgAu/8JAAMANP/v/wwAAAD9/83/TADw//r/+/8DABwA5P8SAAcADwAQAAYAPQD2/3IACgDv/wEABQAxAAgA//9i/9L/DQCj/vn/BADd//r/x/8JAFX/CAD5/wAA8v/6//3/IwAJACAABQDx/wgACAAjAHH//f8JAAkArP/+/xAA+f8AAKL/AQD6/w0AAgD1/xUA5/8HAA0A+v8wAPr/BAANAAcAKQAiAA0A/v8BAP3/AwADAPv/9f/y////GQAjAAIADgAMAO//CgATAAEACgBlAAkA//8KAPz/CAACAAsACQALABoABwAGAAEADQD6/wcA+f/3//7//f8zAP3/BwDd////+f8GAAQAAQAkABUAAQABAAAACQALAAAA6P///w4A//+j/+j/AQDy/wQAAwABAA4A+f/6/wwABQATAPz/4f8CAAQABgD+//D/6/8TACwAGQBu/wUADADq/wYA8//t/+r/DQAcAHH//v8AAAcACwD4//z/+f8CAL8ADAACAP//BQASAP7/9//4/xoABQACAPr//f8HAAUABQAGAA8A8P8RAAUAAQAFAAMACgD3/w4AFwAAAPz//P8CAAYAAwD3/wkAAQALAAoAAwD8////FAAMAAgAlv/+/87/FAAJABsA//8RADv/+f/9//3/DAANAPr/FwABAOf/9P8vAAgAAQATAAkAAwBc//D/+/8AAAwA1/9KAAwA+P/4/wEADwDy//z+EgAFABsACwAMAPz/BwANAO7/k/8OACP//v8CAAUA1P8HAND+7/8KAOP/9//p//j/8f4OAPH/BAD9/xAACwAOAA0AHwACAPf/BwATADQADwAMAA4AAgD7/wQAFwD9//v/BwDm/wAAAQABAPT/RQDq/wUABAD+/98AAwAIAJL//v8AAM7/BwABAAIABQD1/wAA//8NAA4ABQDt/ykA/v8GAAgA8v8GAPr/AgAPAGEAEgAFAAYA8f8TAPL/AgDu/wAAFwAEAP3/CwALAAcA/f8BAAIABwAMADMA/v8BANf/AAAIAAQACQD9/yEAX/8AAAcA+f8mAAMAAgDq//3/+//8/6X/1f8GAAkAAADd//v/GQACAPj/8P+dAA0ABADg/wcAAQAFAPn/9//k/wUAAwAdAMv/BQD7/+7/QAATAAUABAD+/wMAu//5/wgABAALAAoA9v/s/wIA1f8TAP7/9v/0/xIAzf/4/+//DQAJAP//+P/+/wwA/v8JAAMA/f8AAAgACAABAPv/w/8LAPv/CgARAA0A///g/wAADQD///X//f8NABIADAAEAPz/AgAFAPv/FAAcAPX/vAAPAP7/GQD6/wUA4P/5//3///8JAAoACAAdAP7/9f/9/xwABgB6/w4AEAAHAJ7/7v9o/wIA+v/U/0kAAAAMAPz//f9j/+P/TgAQAAwAJAC8/wwA/P8PAA4A6f94ABAADQDv//3/EwDQ/wwA1f7l/wMA8f/+//L//f/r/goA4v8BAAUAAgDL/wgAFQAWAAcA+v8GAPn/GgAWAAIADAD3/wIA+v8jAAMA9f8MAAEAEgDU//j/8/8qAOz/AAAEAPb/KgD7//z/9v8EABsAIAADAAIABQALAO///v8QAAkA6//8/xcAGADn/wYACgD9/6f/DgAAAPb/XgAZAP//AQD8/xYA/v///wUAz/8ZAAYAKgACABIAFAABAPz/+P/5//z/OgD8//7/5//6//T/+f8HAAcAGAAWAAAA/////zcADQAGAOL/BADz//f/yf/h/wEAAwDx/w8A+f8SAMb/9/8DAAYAgQAFAN3/AQD7/wgA+v9GAOP//f/f/+D/9/8BALX/+P8HAAoAAgDt//z/BwDE//r///8EAAkABwD8//n/BgAFAHH/AgD0////EQCH////+v8gAAcAAQAKAAIA9f/+/wUABQD7//H/AwAvAP3/+f/+/wYA/P8AAAcAFf/8/ycAu/8DAAsA6P/p/wMAIQABAAAADAD+//X/DgB6AHH/9P+8/wkA/f8ZAAIACwAFAPn/BADz//j/aAD9/xIA/v8AAPX/DAACAPz/DQAQAAgA3v/v//L/AgDN/woATAD7/xAABQADAA8A9f86/4MACwAbAAsACQD2/wgACADo/8b/GQANAPz///8IAM//BwC0/ur/BwAEAA4A/P8AAO7+BgAUAAEA3f8BALwAAgAWABQAAAACAAwACgDz/wsA4P8FAAEAAwAHABAACAD3/woACwANAEn/+f/g/xgA5f/6/wMA+f/1//3/uP/1//z/8//3/wIA//8CAIP/1/8IAAD/AQABAPz/JQAkAN7/AgAFANz/AgAMAAgA+P9gAAQA/f/x//H/EgDz/xIABADv/xQABgDQAPb/IwAaAAAAAQAOAP3/AgBBAAUA+//x//X/AgD1/wMA8v8PAAkA+v8LAAkALgADAAQA9f8CAPX/7f/i//T/BwD///L/BQADAF7/BADz/wMADwAUAP//3v8CAPD/AAACAOH/AADx/+D/AgADAPv/EwAJAEUACwAFAPL/BAAFAMX/+P8BAPz/BAAJABgA8P////P/LwD6//b/+/8RAM3/8P/5/wMADwAIAPf/BQBkAAgACAAEAPj/BAD7/9j//f///wgACwAIAPr/AwAMAAEA6f8HAAQACwAHANn/BQAuAAMA/v8NAAEAh//u/woACgACAAcABQD+/xkADAAYAA4A+v/8/+P/7v8MAAkAGgD9/wQA8v8LAAIA/P8DABgABgD+/+3/DQDs/woAQwBHAP//EwDs//3/GADo/xYAGgAJAPz//P8JAOj/CwB2/+f/AAATAA8A+f8MAAwAzv8SAKT+7v8GABMAOgD3/wUA6v4DAMn/CAD5//7/zv8GAA0AGwDR/wQAKQABAOT/CQADAHP/AAADAPn/EgAGAPD/CAAIAAAAvv8CANL/CwD2/8f/DADW//X/BQACAPr/+P/7//7/BwAYAAIACADp//z/HwAFAPf/+P8/ABEA9v8KAAAA//8MAAgAGAD2/1gA7P/6/wMA4/8PAPj/EAAGAOz/DQAAABcADQArAB4A/v8AAB4A///+/zsABgAEAPn/9//6/wIA9v8g////CgAJAPv/GgANAAYA+P/o/wYA9P/1/+b/2P////7/BwAFACQACgAPAPL/BQADAA0A///g//7/5v/3/0T/UwAAAOP/8/8PAAEA+/8HACUAAQAUAAkA9P8DAAgAy/8HAAUA+P/9/wsAAQD3/wQA8v+B/wEA+f/5/xkA9/8IAOT/DAAEAAsAFwADAOb/CAAHAOr//f/f//n/IwDS//T/+f8KAPv/AAD//xEAAAACAAoABAATAHH/AwAFAC4A+v8AAAwA/P+R/wsACwAQAPP/9v8LAP//GQAJABAABAD3/wkACwD1/wkAAQAXAP3/BAD5/wgABwD9/wQAFAAHAAAA6/8HAAIACgBNAEsA/v8NAAEAzP8MAPD///+BAAsA6v/9/wIA4v8GABEA6P8IABEACAD9////BQDL/woAhv76/wYAJABRAAAABQAl/wQAEQD+/9P//f8fAAcABwD9/67//v8rAAMAwf8BABEADQAGAAMA/v8BAAMA/P8JAAUABgD3//z/AAD9//L/4v8KAMD/AQAEAAkA/P8EAPL///8BAJH/CQD///L/2f/m//z/8//8/08AKQACAAsAAADW/wgABwDu//f/XgAUAAMAAAC1/wQA+f8UAAEA+/8IAP//BQDx/wQACwD9/wMAAgACAPP/PgATAPr/7f8EAAgAAQAFAPj//P8EAPj/EAAPAAMAAgD6/wMAO//6//r/7v8mAPT//f8HAA8AHAARAAYA/f8HAAEACQDz/+H/9//6/+n/AwDy//j/7f8kAAgAAQD7/wAAOgD4/xEABgD3////AQDS////tf8EAPb/CQAbAPT/BQD7/xQA9/8YAAMAIAAHAND/9v8EAF4AAwD5//j/8/8IABEAAAAEAPn/AwABAD8A/v/w/wUA+f8IAP3/BQD///3/BAAEAAgA2P/9/wkAGgClAAAADAAEAIL/CQAGAAYA+f/7/w4ABAAVAPv/CQAAAPj/+v/9//j/BgAOACIA/P8GAPr//v8RAPv/AQALAAAACQD6/wEABAD6/x4ARgD9/wsADwAAAAgA5/8EAA8ACgD1//r//f/m/wcABgDz//3/AgAMAPz/z/8BANP/FQDB/vH/AgAcACkA+v8LAOn+///t/wMA///7//7/BQAEAAcApf8CAD8AAwD6/wIA+v9V/wcA///+/wEAAQD2/wwABAD//wYA/f8EAP//+//t/xAAy//5/wIABAD5/xEA8P///wkAFAD5/wUABABq/wAA/v/r//3/XAAmAAYACAD5//j/CAAEAO3/+f9WAAYABAAEABQAAwD2/wQABAD2/wgA/f8DAA0A8/8JAP//AwAGAAMABQAyAIb/CQDh//3/BgD//wMAEwAJAAIAAAAIABUAAwADAAcABgAGAAAA9//Q//P/EwAAAAUAAgACAAcABgD//wgABAAJAPf/6v8NAP///f8IAPr/9//p/9j/BQAEAAQAAwAiAAIAEAADAPv//v8BANf//P/x/wYABwACAAMA+P8DAPn/CgD+/xMA+/8gAAQAKwDe/wsAHwAFAAoACgADAAcA3f/4//7/4f8RAPX/AgC6/+7/DgAEABUABAAIAPX/BgAJAAoA+P8BABwACQAaABQABwDjABMAHwAMAP7/CAD//wMAHAAHACUA/P8ZAAcA8v/4/wwAIgAQAPX/KAACAAgASf8EAAwA9v8DAAYACQBU//n/FwD//wAAHwBTAPz/CQD8//7/EADR/////f8DAAoAAACe//H/HAALAPX/CgD///f/CgACABsAyv8IAK7+9v/+/87/+v/y/wkAMv8LAAAAAAAOAK4AAwDd/g8AHQADAPD/AwACABgAAQD+/xUABgCtAPn/IQD9/6j//P/+//3/9v8OAPH/9v/q/wgAJADw//r//P8JACAABwABAPn/CQABAAYA//8BAPf//v9UANz/BABzAEIAAgADAPz/4P8DAP3/BADz/2wAAwDi/wEAAQD1/wIAGgD9/+//HQAEAAQA/v8VAO7/AAAYAAMABQAMACkA/v8FAGD/BwAMAP7//f///wgABQAHAAQA8P/9/wQAAQD4//7/GwD1/8D/9P8AAC4ADAAFAAoACwAMAPP/FwD4/wYA8v/l//3//P8LAP3/9P/J/xsAJAAZAMr/BwD6/+v/AQAOAO7/RwDG/wIAF/8BAAQA/v8JAOP/+//x/////v8AAAEA///8//j/CwD8//v//P8GAAoAAQABAAUACAAEAAgABQDs/xQABAD4/wkAUgARAAEAFgAQAAMA+f8GAAoABQACAPf/IQDy/xEAGAD8//n/DQAYAA8AAAAcAAMABwAjAAkAJgANABMAyf/z//f/CwDo/wcA+P8dAAMA1/8eAP//EgASANn/CgACACf/7f8TAP7/AwDu/1UAAwD+//v/BAAcAOj/JQAMAA8AGAARACwA7//+/wwA9f8QAA0Avv/7//j/FgDT/xQAl/7m/wUArf/8/+n///8X/wMA/f8CAPH/9v8LAA8AAgAvAP//5P8GAAUAKgB0/wEAFgAHALr//f8yAOL/MwD///7/CQABAAMA9P8JACEA9f8bAO3/LwDz//n/SwABAPj/JAAUAAoACwAHAPr/8/8BABUA+v8BACcAOgD//wMABwDu/w8A/P///+r/cQAQANr///8IAOn/AAAQAPv/BwAfAAAAEAAGACwA+/8CABoACgD//wYAMgD7/wYAYf8MAAYABQAAAPz/EwAKAP7/CAC9/woAAgD8//f/AQATACMAr//w//7/Df8IAA0ABAAHAA0A6v8NACUACQDQ/9//BQD2/wMA+v/0/9T/FgBQABwAcP8AAPH/5//8//7/AwBD/+n/AQA4/wkAAAAFAAYAAAACAOn//f9YAP3///8DAPL/CgALAPn/yP/q//z//f8FAPb/DQABAAkA/P8qAPj/EwD///P/CACw/g4A8/8WAAAACAAJAAkAEgD9////9/8TAP3/DAAYAAAA4/8IABcADwANABEACADr/yAABwAiAPL/EAAo//b/AgD6/3AACQADABwACAAgAPD/6P8JAJn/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FQAjAPz/7v8EAA4AEgAEAPf/+v8nABsA+v/j/+//9P/8/wcABwD7/wMAEwDu/wwA/v8EAMn/3f/2/+j//P8HAAAA6f/M/wsADQDx//z/CgATAPr/HAD///j/BAAIAKT/Tf/w/+//DQABAAoA2P/1//T/HAD8/wUAAQAHAPb/CQAEAOL/CgAFANz/9/8nAAoACQD///3/9/8AAAYA9v8FAAoADgD6//z/9f/6//3/8v8RAPj///8UAOX//P8YAEsA7/8aAL//ff8FAA8ABACS/wIADQAHABwACwAHABQA8//+/98A5P8LABkAJQAIAPH/+P/x/wcAAQD7/xMACgD4/9b/5/8YAP//XABJAAAAEQDv/t//CQDP//P/FAABANz/CQAGAOL/AgD0/+P/AwAUAAsA9P8HAA4A0P8XAH3+2v8FACwAhADv/wcAHf/+/wwAAQDf/w0AAgALAB4A//+u//7/IQD+/7f/AAA/ALf/9v8IAP//HgD5//3/BwD+/wAA5/8DABsA9v8TAML/HADV//v//f8VAPv/9//l//L/AgDw////EgDr/83/8f/6/+X///9ZACQAc//9//X/IgAIAP7/CgD8/10AJADk/wAACwD0//D/JwD3/wcABgDs/wcADwDx/ysA9/8MAAMA/v/7/y4ANQAGAKv/KwAIAAcA+/8LAA8ABAAOAA4AFQD5/wkA/P8TAPv+FgD6//L/pP/4/wIAEQAIAAIADgANAPz/DAAQAAgAvf/k//b/+P///wMA9//6/9j/KgATAP//BQDx/zcA//8MAAsAAQD5/wwApf8DAAEAAQD+/wgA/f/8/wQACQAfAPj/NwADAA8A8f8PAMH/9P8HAAIADAAWABYABQAAAAAABADV/wsACwD4/wUABgANAPv/CQD4/xEA/v8HAAoACwAEANr/+v8HAA4ArAD+/xoAaQCe/xwAAgANAGgAAgAMAP3/FQD+/wQA///2////n//5/xIABAAYAAEACQAGAPX/DgD7//7/DgAQAPX/8f/9/wMA+v9CAEcABgAQACIAFAAGAOH/CgAIAAUA+v/+//n/8P8AAAMA8P/9/wUADADv//j/CADQ/xUA6P7s/wgAJgBGAO3//f/y/gQA+v8HAAoABgACAAwABgAPAPL/AgAtAP7/+//7/1P/NQADAAQA9/8eAPz//f8EAAMA+/8CAAQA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AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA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3//z/+D/5P/8//H/DgAJAOj/c//7/x0ABwDz////+f8HABEA/P8WAAYADADy//f/AQD4////9//g/xQAxP/e/wgA3f/5/wsA5f/c//j/AAAAAPX/DgAMAAwADwAOAOj/6P/u/+j/JAD3//v/8/8XAP//DQAVAPj/BQAOAPn/EAAlAFYABADs/wYA9P/p//v/CQD0/xEADQAMAA4A6//6/wUABgDr//z/8P+K//D/KAAVAPv/QADi/+f/uf/2/w4A+P/9/wwA9P8RAPL/+f8TAAAACQDp//7/MAAdAAwAGAAIAAEAFwD5/wcA7v8LAAcANwAbABIA///+//D/6//x/wcA7v8lAAUA+f8KANT/CAABACQA+v8IABAA7v/z/8H/CwBlAOX//P/+/9z/7//w//f/BQD1/xcA7v/q//b/FADy/+3/EAASAOX/w//w/wUA5f/v/zj/uf/3/yMA7v/z//H/3v8KAA0AAQAMAOX/CwDt/xUAGQBVAPz///8WAPP/BQAZAIP/DQBXABsACgAgAAAA9/8SACD/CwAHABcA8v/r/+L/9v/7/xQABwDp/xgAFgAC/wQAAQAFAAAACwDz//r/DgDy/x0AFwD2/wkA9P/0//P/AgATAB0A9////wQA+//1/wkA3v8AABUA9v8RAPf/1v8VAAUA+P/9//H/KADV/+3/vv/g//j/9/8AAAEA8v93/wEAIAABAPT/CAD+/wcAEQAHAAMA3P/4//H/AAD///3/+//0/+j////B/9f/MADZ//T/CQD7/9D/GAAEAAYA7/8VABMAFQAIAAEA8//w//D/7f8iAPX/CwD9/xQA/v8EAAQAFAACAA0A9f8HACkAVwDl//f/BQAEAOv///8LANj/BQAQAPb/DQDs//f/EwAIAPD/AwD8/5L/8f8KAO3/BABAAPn/5P8UAPb/AQDz//f/CAAUAA8A7v8GAAwADQAQAN3//P8aABEA+f8WAAIAAQAOAOb/CwD2/xIADAA+APX/+f////r/2v8EAPD//v/x/wcA+P/+//z/GAD5//r/HwDu//j/DwDv/+b/vf/Y/2kA6v/l//z/3P/h/////f/5/xYAFwD5//b/7v8ZAM3/7f8WABYA0f+7//z/CADw/+P/Z/+9//3/JQD2//3/EgDf/wcACwAOABsA8v8IAOD/DwAUAEoABQADABcA8/8RABEAbP8aAEcAGAAFABcA/P/z/w0AIf8TAP3/DgASAOf/8P/0//r/CwAOAP3/GgDz/wP/FAAIAA0AFQAHAPj/9P8SAPL/FwAQAO3/EgDv/wUA7//1/xIAFQDx//v//f/5//b/EADf/+z/FQDk/xIA9P/r/woA9//+/wsA8P8WAN//+/8IAOz/+P/x/xgAEgDv/4L/7v8oABQA+f/s//j/EwAOAAkABAAFAAQA9f/6/woA+//+//3/4v/v/9X/5P8iAOf/+/8FAP//7f8BAAEAEAD0/wkAFwALAAUAAgDc/97/6P/u/x4A7//x//P/DwAAAAAA/v8XAP//CQDw/xUAKABVAAsA3v8DAPP/8P8FABEA//8TAAsABAAUAOX/+f/4/wEA8f/+/wMAp//z/xoAGgAnAFEA5P/b/xUA9v8DAAQAAAARACoADQD4//3/CQDz/xAA4f8SADYAJAAAAAYAAQABABoA8v8PAO7/AgD5/ygAFAD5/wAAEQD2/wgA+v8IANf/AgDz/xEAAwAAAP7//v8kAOb/DQARAOX/5/9y/w4AaQDT//r/6//h//D/5P/0/wUA8/8SAPb/6f/y/wQACQD5/wcAIQDY/9D/AwD3//L/8f9e/7P/8P8iAOb/8/8TAOL/AgAHACIACADy/wwA/f8MAPj/RQDw/wAAFgD0//X/AwCM/xgAUAA1ABgAHADj//X/FgBl/wwAEAA7APn/8f/p//z///8JAA0A8/8MAB4Adf8YAAEACQAaAAYA+P/5/wwA5P8mACIAAAARAPH/6P8EAPD/GQApAOf/8f/9/wAA+f8WAN7//f8NAAcAGAD9/+L/DgAAAAEA/f/w/x8A0v/m/+r/4f/r/+//DwD3//L/dv/8/x8A9P/s/wUA+P8YABkAEgAUAM3/+//7/wYA/v/7//X/5P/0/+3/2v/d//7/4v/5/xQA8v+c/xoAAgAVADIAGgAQABEACQD4/+H/6P/e/8z/JQDU//7/9f8zAAoADwAOABYA+v8KAOv/GwAqAE0AxP/y/wAABwDc/wMABQDt/wUAEwDv/w0A2P/+/wEA/f/s////AQBo//j/DgDp/xAAPQD1/+P//v/1/wkAyP/k/wQAOAAPAPX/DAADABYACQDt/+v/EAAkAP7///8FAAIAGgDz//3/+/8RAB8AMgA5AO//CwDx/9z/EgDy/wUA8/8iABsAEgAAAAgAAQADABIA9P8QABcA7P/8/xwADwBvAOb/CgAYANn/7P/7//v/AQD9/xIAGwDx//X/DwAQAN7/BQAbAAkA0f/5/yEAAADp/yv/uf/T//H/6/8AAB8A4P8GAAoA9P8fAOv/DwDq/wEAFgBFAPr/AgAZAAIA7/8MAIr/9f9IAAsA1/8DAPP/4f/C/07/DAAMAPv/EADm/+T/1P8CABMABADg/xcAEACZ/woABAAQAA8A9v/1/wIA0v/s/x4AAQD9/wQA8v/6//v/6v8bABkA9f8GANb/9v/x/w4A3v/3//7/9v8SAOn/+v8YAAcA+P8NAPL/DgDV/+//6f/o/+///f8XAAQA6/+A/xAAIgAFAPT/+//4//z/CQD//0UAAwD4//D/BgD5//7//f/0/+j/BwDB/+T/AADI//P/DQD5/wwA9f8EAAYA6P8aABAABQDQ/w4A9P/v/+v/1v8cAPD/EQDt/w8AAgAOABUAEQAMABQA7f8BABkATQD9/+n/DADn/+X/+P8PAN7/DQAFAA8AAgDy//T/+f/1/97//f/9/3P/7f8bABwABwA5AOf/2P8JAPn/BQANAP7/HAC0/wgA7v8IABEAEwAWAOP/+f8fAB8ADwAYAAoA/v8SAAAAAwDt/xAAHAAnADwARAAhAOv/5P8JAPD/BgDt/xYABQAGAP7/+f/3/wUAGQD7//v/CADs/+b/HQAQAHYA5f8WABsA2v/i/+7/9f/4//v/IADu/wQA//8XABIA5P8QABUACQC7//L/EQAAANf/Gv+8//f/AgDw//v/+//e//3/AgDD/x0A6f8BAOP/8/8VAEsA9P8BAAoACQDu/xQAhP/f/1UAFADu/wQA8//q/xEALv8PAAAA+v8BAOD/7/////X/FgAMAOP/EQAhAFX/LgD//xYADgD7/+j/7/8MAO7/CgAcAOr/BwD2//T/CADx/xMAJgD1//7/CAD9/+//DgDe//3/IgDu/w0A5P/0/xYACQAOAOr/+P8IAO7/8f/D/+j//P/4/8j/AQDz/3r/FAAbAAYA7//7////BQDv/wIAPQD+/wEA+v/4/wUA8f/5//f/7f8LAMn/3f8CAMb/7v8GAPf/AgD9//j/FADt/xUAEgANAAAADQD0//X/7P/g/yAA9/8NAAkAKAAGAAcAGAAZAAYAFADo/xAAGwBQAAEA8f8KAO7/3v/+/wkAzP/5/yEADwD9//H///8GAAcA4f/v/xgAaf/x/xIAGQALADgA6f/n/6H/8/8SAPX/+f8LAKP/GADw//b/AQATABEA5f/3/x8A5P8OABwAFQD4/xMA/v8FAP3/EAALACUAMQACAP7/NwDq/wsA8f8FAPf/JAAIABAAAwDl/wgABQAcAPr/BAATAO7/8/8TAAIAcgDl/wgAFADc/+X/7/////v/+/8eAOD/+P/4/w4ABADp/w8AFQAAAL7/+P8UAAQA5//5/rr/3P8EAPH/+/8ZAOH/CAASAAYAGQDi////5/8EABAAUQABAP7/FgD7//P/BwCA/wYAWAASAOH/BAD0/+T/HgAW/wwABQD3//3/6v/m////+f8PAAwA4f8SAOD/Of8UAAIAEAD+//3/9v/4/9v/8/8NAPj/5P8PAPr/+/8DAPz/FAAVAPT/BQD8//v/8v8SAOL//P8cAPn/DQDx/+D/FgAAAPf/DADy/x4A5v/y////5P/z//7/DwABAOf/eP8OAB4AFwD0/wIA+v/+/xoAAQAxAPv/+//0//X/BQD5//v/+v/I/xEAu//o/xEAyf/1/wQACAD5/wsADgAiAOj/GAAKABUABgAIAPb/7v/z/+D/JADy/wYA8v/m//n/DwD3/wwAAQD9/+7/BwAeAFEABADx/woA/P/s//b/DQDP/xAAAgANAAYA6v/+/wMAAQDo/wAA+f9z/+7/FAAFAAcAPgDv/+D/EgD2/wcABAD8/wsAnf8PAO3//v8RABAAmQDj/+//GwAkABAAFwAMAP7/DAD3/wgA8P8OAAgAKgAuADYABQAFAPH/CADq/wEA6/8WAPv/CwABAAcAAQD+/x0A/v/7/wYA6f/k/wMA5f9uAOj/EAAQANn/8v/1//v/BAD7/yAA7/8IAPb/EAABAOf/DAAYAAEAuP/1/wUAAADh/1f/u/8CABUA8P8CACIA3f8AAAEA3f8VAOj/BgDm/wkACQBRAPL/8v8QAPv/6/8KAIP/BwBYABQA9/8EAPr/6v8RABz/AgDq//7/AQDp/+///P/7/wEACgDn/xQADwAZ//r/BQAVABsAAADc//r/DADt/xIAGQAZAAEA9P8EAAYA//8bAAsA9f8CAP//AADw/wwA4f8GABYA4v8TAO//0/8TAAAA+//6//X/LACR//D/vP/k//f/1P/V/wUA+P99/wQAGgDd//X/BQD+/wMACgATABwA///1/+P/+/8JAA0A/v/4/+X/CgDC/97/CQDT//T/AgABANb/AgAFABIA9f8VABcAGQAAAAsA7//r//P/4f8kAPH/AgD7/xYA/f8GABkA+P8CABAA9P8LAB0AUwAEAOv/CADz/+n/AQANAN//9v8QAAUA+P/s////EQANAO3/BwABAIL/8v8nACEACQA8AOj/5f8bAPf/DQAGAPv/DACu/xUA8P8AAPL/DAAVANz///8aAPD/CAAVAAgA/v8HAP3/BgD1/woAAAAyACYA8/////v/7f/3/+3/5f/3/+j/EQAEAAIADQAAAAEAIwD5/wYAEADy//n/9P8PAGsA6P8NAAoA2//h//D//f/6/zwAHAAKAOb/9f8IAAIA3/8TABMA/v+8//f/EAD5//z/Dv++//n/FgD9//v/EwDc/wsADQAFABAA4/8FAOL/CgAUAFEA/P8FABAA+f/7/x0Ahf/y/1kACwD//xIAAADu/9b/KP8JABEAGQATAOv/5v/2//b/DwAUAOb/HADd/y//CgD//woAFAADAAAA+f8HAPH/FgAFAPX/FQDx////+P/v/xsA/f/2//n/8//S//P/DQDg//n/DgD6/xYA8v/b/xAA/P/8/wMA7P8WAOb//f///+b/7v///x4A/v/1/37/EQAbAAsA8P8CAPn/BQAJAB0ACwDt////+f/6/wYA+v/9//X/zP8GAMX/5/8JANf/9f8DAAEAAwAFAAYAAQD1/xoAEgASAOP/EwDu/+3/7//p/yIA8/8KAPT/5f/+/wsAJAAWAAAACgD2/wkAJABUAPT/4f8FAP3/9P8AAA0A5/8MAAwAAQALAPD//P8DAAIA6v/7//j/g//y/wwA7v8HAD8A7P/h/xYA+//9/wEA/v8MAO3/AwDv/wgAFgAFABIA8P8FACIAIwAIABoAAwD//wYA5P8GAPP/CQDv/x8AHwD6/wQAAQD3/wcA8//6/+j/AwD0/wMADQALAAIA+f8jAPj/+/8HAO7/6v/h/xYAbQDq/wUAAADb//P/8v/1/wcABgAfAPb/4f/1////CgDm/xEAFAD9/8L/9P8EANH/6P8z/73/9P8hAPL//v/s/97/AAAJAAcADwDv/wkA6P8OAB4AVQD3/wQAEwDy//z/CgCC/wcAXQATAAcAHAAAAPT/DAAg/woA/P8GAAAA6f/0//b///8TAAUA6P8XABoAK/8GAAEAGAANAAkA9P/6/wEA7/8YABQAGwAHAPL/9//2//X/FQAMAO3//P/2/wYA9P8OAOH//v8WAPD/GgD3/+H/EwD9//r/+//y/yAA1f/p/83/4v/z//j/DQADAPH/ef/2/xoAx//3/wgA/P8HAA4ACwDz//r//f/5//7/BwD3////9f/x/wEAvv/i/xcA3f/3/wEAAQDW//3/BQAJADQAGgAWABMABQDZ//X/7v/1/+P/IwD3/xIA9P8UAP//BQAMAAYAAQDx//v/EAAgAFMA+//s/w0A7v/k//7/AwDS/wcAEwD1////6v/+/w0ABwDu//v/+/9+//T/4P8eAP7/PAAGAOb/z//y/w8AsgD9//7/FAAUAPf/+f8FAAsACgDv/+z/GAAUAPn/9P8BAAkACAAFAAQA9P8HAOX/IQD///r/BgAAAOj/DwD3/9v/8//+/wkAAAABANX/AAD9/x8A+/8MABEA6v/0/6//DABoAOb/DAD9/9z/6f/y//r/BgA+ACEA7v/v//T/BAAgAN7/EwAPAPD/vv/4//7/BgDy/yL/vv/w/yQACACw/w8A2/8LABIAEAAYAOD/CwDo/w8AAwBQAAUABAAQAPX/+v8HAHz/JgBbAAsACwAhAPz/9f8gACn/DAARAAIACgDq/+v/9v8AABYALQDq/yIADwAD/w0AAgD//wUABADz//v/BgDw/xgAFQDf/xoA9f/w//n/9P8aACAA9P/7/wMA/f/y/wwA5f8AABMAAAAOAPX/2v8JAPT/9v/8//P/KwDZ//3/9P/k/+z///8IACIA8P97//r/GQAOAOn//P/6/wsAFAAAAP3/8f8DAPH/+/8IAPb/+//s//D/DwDL/+H/GwDd//T/+v/8/wQABQAEAAcA6P8fABIADQAGABIA8v/d/+r/5/8iAAYAzf/6/xMA/P8HAOj/4//8/wwA8f8CABwAUgARAOX/8P8BAPD///8FANH/BwAPAAEAEgDt//n/BAAGAOf//P/6/37/9P/c/9n/DQA9APb/4/8BAPD/AQDt//v/BgAfAAcA8f8GABAA7/8RAPP/AAAhABoAAQAgAAEA8v8GAPb/BAD2/w4AHAArAOf/AAACAAEA5P8TAPH/CADx/wIA+f8AABEA/f/9//j/IwD8//H/CwDy/+v/rf+6/2wA4v8CAPn/3f/8/+//9P/9//f/GwDr//P/7/8VAA8A6v8UABUA2//G//T//f/5/9j/WP+7//r/JADv/w4AAwDg/wgA+/8OAAcA8f8IAOn/EQD4/0kAAAABABYA7v/V/wwAhf8lAFcADAAPACAA+//2/xwAIf8LAPL/AAD3/+f/7//8////DAAHAOr/EAAIAPv+DAAIABQACwADAPn/AAALAPH/GgAQAO3/BgD1//7/9P/9/xYAKgDs//H/+v/9//X/DQDe//f/EgD+/xEA9f/g/xQA9v/8/wMA9f8lANb/6//w/+b/AgD4/w8ABQDn/33/9P8hAA4A/f8BAPz/CgAVAAcABAD1/wAA+P/6/wUA+f/4//L/5P8JAMD/3P8OANX/7v8HAPz/uf8GAAYADwDx/wkAEQAPAAoAzv/o/+b/7//g/xwA7/8EAPL/EgD+/wQABgADAPz/FwDx/xIAIQBRAAYA6//Z//H/5/8FAAQA7P8PAAoAtf8TAPP/9/8JAAYA7v/6//r/hv/z/xYADgAYADsADQDo/xMA9v8UAP7/+v8IAC0ACQD2/wAA/f8GABMA6P/m/yMAGwARAOf///8CABQA/v8GABUADgAWACYANwBMAAMA5f/l/woA7/8LAPf/FwASABEA+v/9//3/CAAXAPj/BwAQAOr/7/8eAAsAbQDv/wsAJADc/+j//f8BAPb/+v8cAOz/CAD2/w4ADwDs/x8AEQAMAL//6/8YAAcA6v8V/7r//f/9//D/AAAZAN3/CwAQAOT/HwDo/yAA2v/N/xsASwDv//3/HgACAO//AQCA//n/TwAVAO//9v/m/+T///8Z/yAAAQD4//D/4v/m//f/+/8FAAcA5P8LAAEAYf8HAP//EgAKAPL/+P/5//T/6//c/xsA6f8HAPz/CwANAAMAEgASAPH//v8BAPz/9f8VAN//DQAXAPL/EADn//v/FwABAAUA3f/3/xYA8P/1//b/9P/n/wMA2f8AAP3/gf8TABoADwD2//b/AAADABIABwA7AAMA8f/7/wEAAgD9//v/9f/b/xIAvP/i/wsAx//5/wQABgAGAP///f8GAOv/GgAMABAADQAQAPL/7P/x//z/HADs/wkA/f8JAB4AAgAaAA8ABQARAOf/BAAdAFMAAADx/xAA8//s////DwDt/+z/DgAQAPr/4/8DAAAA9v/t/wwABgBy//3/HQASAAsANADp/+b/EAAUAAYADgD5/xgAUP8WAPT/BQAIABIA9P/h//j/HADr/xMAGwAXAPX/EQD5/wEA8v/9/xcAKAA3ABMABQD2/+//DgDx/wIA9f8aAPX/BwD6/wQABwAGABkA+P8AAP//5v/m/yEA/f91AOn/HAAgANn/6//4/wQAAQD9/yIA8/8QAPn/CgAHAOj/BQAaAAcAu/8EABcAAwDy//f+uv/5//3/7f/+/wwA3/8EAAIAxv8fAPf//f/s/xoAFQBOAPX/BwD9/w4A8f8PAIX/CwBYAAsA/f////L/4P8pADb/EAD6//X/DQDk//D/9////xUADgDn/xQA7v9N/yAAAQAYABEA5//3//f/GADe/ycA8P///w4A9//3//v/8P8IAA8A+f8KAPf/AgD5/wwA7/8BABkA9P8JAPD/4/8YAPz/8P8VAPX/5v/t/+f/zP/s//P/9/8BAAIA6f95/w0AEwAGAPL/BAD3//z/AAAOADsABQACAPz/9/8KAFIA/v8GAMv/EgDF/+n/EgDR//X/DgD9//n/AQAKAAoA+P8VABsACgD//xAA9P/y//j/6P8jAOX/DQDy/+r/9/8IABcAEQD///r/+f8dAB8AUAACAOv/CgDz/+3/+/8TAMr/FAAOAA0ABgDs//3/EwAVAO7/AgANAG//7/8WABYABwA+AOr/3/8MAO3/EwAHAPf/BABb/wYA7f/s/w8AEAAYAOL/9f8iAAwAEQAYABAAAwANAPv/BwD7/xEACwAiADMA+P8YAAUA9f8MAPT/+//4/wsABAACAP///v8BAAAAIwD8/xIAFADv/xMACwAIAHEA6/8VABQA3P/0//D/CQAHAAYAGwAGAMT/AAAZAAoA6P8XABkABAC0//P/FQADAP3/Zv/A/wIACADx//z/CQDU/wYADwDt/xgAsP/0/+P/2/8TAE4A9f8FABMABQDv/wUAg/8KAFkAEwD7/wsA9P/p/3sAWP8PABAA/v8AAO//5/8EAO3/BQAHANv/FgAFAAL/BgADABIAEgAAAPb/AwABAPP/9f8bACAACQD3//7/DgDy/xIACQD6////2P/6//f/DADd/93/dAD4/xkAzf/e/xoAAAD1/+r/9f8HAOT/+f/r/+z/5v8EABwACwAIAH7/DgAPAOD/9f8NAAIA+//q/xQAMAD+//b/BAD4/wsAAgD///D/9f8KAL//5v8JAM3/8//9/xEAAQAAABMADwDt/xYA/v8WADQADQAAAO//7////yIA7P8KAAAA/v8IAAkABQD9/wEADgD9/+b/FQBSAAAA6/8OAPb/8v/8/wQA2//7/w4ACgD0/+//AQAOAP7/6P8PAAQAbP/x/xYACwAQADkA7//k/xcACgD//////v9iALr/CgDy//X/AQAMABkA7f/6/xYAKQANABQAAgAKAAoA+f8FAPD/CAATACgAKwADAAIA5//Z////+P/p/+n/BQD5/wYAAQAOAAQABgAgAPf/y//4/+j/7v8JAAYAdgDq/zgAFgDb/+X/7P/y/wEAKAAfAP7/6v/8/w0ABADj/w0AGQD//7v/8v8OAAEAlP8p/8H/5P8aAP7///8XAN3///8GAPL/EQDv/w0A6f8ZAAIAUAD9//f/CwAAAPn/IQCH/wIAWQAJAPT/DwD3/+T/GAAm/wgACwD3/yMA6v8BAP7/+f8OABQA3/8XACgAAP/8////GQAOAPz/2/8EAOj/6v8mAP3//f8BAPT/8f/+/+X/DwAKAPX/FAD0/wcA9f8LAOz/+/8WAPn/DAD2/9D/GAD9//r/BADy/xoA6//w/73/8P/x/9L/CwAIAPL/e/8SABAAAwD0/wcA9v8TAAgAFwAeAP//FAD+//3/EgD+//z/DQD4/w0Axv/p/wsA1v/0/wQAAQDl//X/DwAEAPL/GAAUAA8AAwACAPz/8P/z/+H/JwD3/wcA+P8WAPr/CwAFAAwA/v8EAP7/FQAbAE8A///l/wQA7P/l//v/DADe/xwAEAAHAA4A5/8AABgAAgDt//D//v9w//L/AwAJAAcAPQDz/93/LgDx/xoA5f/5//v/1f8RAPL/8v8WAAYAFAD4//b/NQAYAAgAEQAPABUAAwD4/wcA5v8GABYAHwAmACwA///q//P/CwDv/wcA8f8ZAAoABgAHAA0AAgAEACEABQAKABgA8/8SAP//CABxAO7/KQASANv/7v/c////BgAIACIA7P/k//j/DQAGAOf/EQASAPz/uf/p/wgAEADr/wf/w//y/xcA9/8BAAAA2P8FABAABwAJAKn/BwDo/woACQBQAPf/AAAXAP//8P8JAIX/EABdAAYAAwAXAPr/7P8JAB3/CAD8//7/6//t/+r//f/w/w8AEgDl/xsACQAA/wkAAgAFAFsAAwDk/wYAAQD0/xcAFgDi/woA+P/z/wkAAAAIAAkA8P/1/wIA4P/1/wQA3f8GABUACQBhAPz/1f8TAPz/+f/b//j/JQDp//f/7f/s//T/BgDj/wEA9v99//n/EgAaAPX/EgACAAAAEAD+/xAA8P8DAMf//v8VAPL/AgDz/+7/EgDC/+r/DwDZ//P/9/8IAPb/PAASAPz/7/8YABMAGQAFAOz/BwDs//b/8P8jAO3/DQACABIAAQAJABEABgD7/xAA+//j/xcATwAHAPL/BAAnAO///f8DAM3/5f8QAPv/AQDm//7/CwAFAO//AAD5/3L/7/8bAPn/DwA6ABMA4P8ZAPr/9v/6//3/CwD4/wQA8f8LAAUAHwANANn/5f8eAPz/BAAFAA0ABwD9/9r/BAD0/w8AHAAZABwABgD///v/4P/7//D/CgDu/wYA/P8HAAgAEAADAPr/IwD//9H/BADl/+b/7/8pAHEA6v8UAAwA3P+x//T/+v8HAAUAHwDv/wIA9f8JAAQAz/8PABUA9P/C//z/+f/t/0//Rf/B//j/HwAEAAoA/f/g/wYA/f8HABAA8/8HAOb/CQAYAEwA/f/z/xEA9//8/wsAg/8WAFsADAANAA0ABgDv/wwAGf8GAO7///8BAOj/CAD6/wEACwAZAOv/HADk/yf/BQAKABQAEAAFAP///f8HAPH/FQACAPb/BQDz/wAA9v/8/xMACADn/wIA/v8FAPL/EwDl//v/BgAB/wsA9//a/xEA8//4/wMA8f8rAOb/+//Z/+r/8//1/wQAHADy/33/CAAZAAYA9v8JAPj/EgAJAPn////c/w8A+v/5/w4A///+/wQA3v8EAML/7P8TANv/9f8LAPv/1P8LAAQABgAIAJgADwANAAMACADm/+v/9//t/yUA+v/W//T/6v/7/wMAAQDz//z/CAD3/xYAIABSABEA7P/9//7/8P/+/wQA6P8RAAsA9/8TAOv//P8RAAYA5//+//r/ff/z/+D/KgADADYA5v/m/wYA9P8UAAcA//8FABAACQDt//r/EQDj/w0A3/8IADQAEAD//xQAAAD//wMA+/8EAOv/AwAkACAACQD4/wUABgD//wgA/v8CAOv/CAADAP3/BQD3/wIACgAhAAMADgATAP3/9//f/xEAbgDp/xAAAADc//j/0v/+/wsAGwAiAPn/3P/y/wkADADj/xMAFgD+/77/8P8AAAkACgAk/8P/8/8iAPL/4v8KANn/CgAQABEAEQDy/woA5/8KAAgATwD1/wYAEQDy/+n/CACD/xIAXQD9/wsAHgADAPX/CQAl/wcAFAA6APv/7v/q//7/AgANABcA5/8cAAkAMf8IAPL/9P8PAAQA8v8AAAoA9P8WABIAKAALAPf/+P/1//v/9f8TAPr/9//+//r/+P9xAN3/+v8RAA0ADwD8/9r/BAD1//T/9v/0/xwAmf/0//X/7v/j/wIAEQDN//T/gv8BABUA3v/w/wYAAAAUAA4AEAD9/9X/9v/8//j/CwD3//z//P/t/wYAyf/h/w4A5P/3/wIABQDs/00ACAAHAPX/GwAPABQAAAAXAPH/3v/y/+L/IQDv/wgA8/8IAPn//v/4/wUA9/8UAPj/DAAgAE8Akv/w/w0AMgDy/wQA///O/wUADQD7/wUA7//5/xEABgDs//z//P9y/+//AwDF/wQAPQACAOr/DwD7//3/BAD2/wQAHAAKAPX/EgAFABYACgDn/wYAFQAYAPf/GwACAPz/DgAAAAYA8f8BABUAIQALAPr/BAAHAO7/BQD2/9H/5f/z//X/AQAIAAIA+f/7/x8A9f/+/w0A7f/v/8v/CABuAOX/BQD+/9v/4v/q/wUAAABFABcA8//x/+v/BQARAOz/EgAXAPH/w/8FAAgA/v/7/2L/vv/0/yYAAQAIAA4A5/8FAAIADgD6/+7/DQDj/w8A9v9OAAIACAAXAPD/4f8NAH3/JABWAAYADAAZAAIA8P8dAB//DQALAAAADwDl/+3/9f/+/xAAEgDx/w4AEgDz/g4ABwAdABQABQDw//7/DADy/yIAGQD+/xwA9//+//L/7f8KABcA3//4////AwD2/wcA5P/2/xgAA/8LAPf/3v8DAPX/+f/+//r/GQDQ/wEA9v/u//P/9v8YAPz/6v+B/yMAHwD///T//v/5/wwAEAAGAAUA9v8CAPX/+P////b/AAACAPP/BQC8/9X//P/b//3/CgAEAM//7P///w8ACAAVAA8ACQAKAN//6//r//L/7P8gAP7/CADy/xQA///9/xMAFwD4/wwA9f8TACAAVAAUANz/+//r//b/BQD+//n/BgAJAO7/CQDs//z/BQACAPD//v8BAIj/8v8GAPj/DgA/AOf/4f8CAPP/BgDL//7/BAApAAkA5v/9/xIA3v8NAAAAOQAXACAAHQDs/wIA8f8bAPv/AQDn////FwAoADsAFAALAPD/6v8WAOr/CQDr/x4ADAASAPX/CQAAAAsAGQD9/wsAAADl/wMAIQAOAHoA7P8fACoA2P/o//j/8P8CAPr/HQAKANL//P8FABQA2f8pAB0ACQCv//H/EwAFAN3/RP+6/wMA///v//3/GADj//z/EADN/yEA6P9AANn/8v8gAEgA+f8BAOf/HwDp/wgAg/8OAFQACQD1/wEA7v/i/9H/L/8fAA8A+f8KAPD/7f/s/wEABwAJAOv/EgARAEj/+P8BABsAFAADAPn/BwASAOr/BAAFAAAABADy///////w/xIAHwDz/wsA5P8DAOT/EADj//D//P/4/wwA8v/x/xEAAwAaAAUA9f8VAOj/+//p//z/3/8GAAoAAADy/3n/EAAPAAUA9P8HAP3/AACKABUAOwAJAAEA/v8BAAEAAQAMAAsA7f8VAMT/7P8DAMT/9v8QAP3/BAD//xIAFAD0/xcAEwAOANf/EAADAPT/9//u/yQA5v8RAGIAFQD///7/GwATAAgABAD2/wsAHQBQAAIA8P8TAO3/8v/+/xIA6/8dACkAEQAAAPf/+f8UAPr/6/8DAAoAav/2/xoAHQALADIA4//l/wwA9f8TAAIA+P8vAKv/BgDs/+H/AQAUABYA4//2/xsAEwAVABcADwD8/xMAAQD8/+z/MQANABwAMwAJAAIA8f/e/xEA+v/8/+v/FgAGAAwA+//9/xAA/P8XAAIA+P8aAOv/DQAdABAAiwD6/xoAGADa/+3/+P8rAP3/AQAhAPD/8//+/xoAEADx//z/GQAGALL/6f8OAAUA3/9C/7///v8AAPr//P8dANX/CQALAAUAHgC1/wQA5P8nABgASAD+/wEAJAAWAOz/8v+C/wgAVgATAOD/+f/t/9T/DAAY/2YA+f/4/woA3//s/w8A8P8NABIA3v8YAAMAUf8JAPz/EQAMAPD/9v8aADYACAAsAI3/8/8DAP3/+v8GAOH/GQAJAPT/FQDs/wYA9/8UAAkA+f8qAA8AEgD2/+f/GAD4/9n/EgD8/9//9f/4/+j/9v/6/wEAEAADAOr/fP8lAAkADADx/wgA+/8DACEAAAA5AAIACwD4//7/BgD4/wEACQDv/xMAxP/g/woAy//x/wIA/f////3/+//7//j/HAADABAABAANAAIA7v8BAP7/JQDy/wYA/f8SADAAEgAYAP7/+/8QAPv//P8FAEwA/v/w/wgA8f/z/+X/EgDr/wMAAwANAPj/6f/8//f/DwDf/9D//v9p/+z/JAAUAA8AQADr/+T/1f/w/wMACQD9/wAAwv/0//P/8P8UAA0AFwDt//f/HgAWABMAGgAPAAoADwD//w4A6f8KAAgAFwAvAEoA/v/3/+///v/3/wcA6P8eAAcABwABAN//AAACACMAAgDg/wQA5v/r/xsAAwB/APP/LgAeANn/8P/w//f/BwD9/yMA/f8lAP//BQAMAOL/FQAZAAAAs//3/xQABABd/xL/xP/7/wUA+P/9/wcA4P/3/wcA9f8bAO7//f/d/wAAFABJANv/8v///xIA+P8YAIj/DwBaAA4A7P8KAPL/4P8NABz/DADK//3/6f/p//z/AwAAAA0ACgDc/xgAEgA6//n//f8UAAIA9//q/x4ADQDj/x0AKgDz//H/8/8AACIA+/8ZAAQA+P/z/xEAAwDf/w8A6P/o/yEA+/8UAPj/0f8XAPr/FACm//r/DQDd//f/3//0//j//f89AAcA/f+C/xEAEAAGAPX/BQAEABMABwAKADIAAgD7//z/8v8PAPj/BAD6/+//FgC//+X/CwDQ//n/BgD6//j/CwAVAP//9v8YAA0AGgAEAAQA/f/z//v/9f8mAPf/DQA7AB8ABQACAA8ADgD+/wYABgD8/w4ATQD///T/BwD5/93/9v8LANP/CgAdAAsA7//n/zkABQD4/+b/+////27//f8eAAwAEAA5APj/4P8IAPP/GgAFAPX/AgDH/xYA8v/Z/woAEgAOAOj//P8hANz/EAAUABIA9v8IAP//CAADAA0ABgAYACoABAAYAPX/7/8IAP//AADu/wUAAgAOAPz/AAAGABEAHQAFAPn/IADu/+n/CADo/3wA9P8iABcA3f/5/+T/BwAEAAoAIgDt//v//f8gAAwA//8TABkABgC2/+L/CQAEAAAAIf/F//r/EAD4/wIA/P/T/wkAFQDw/xMAAAAHAOD/9P8LAEYACAASABUACADy/wUAiP8NAFsADwAKAAYA+v/i/woAIP8LAAAA/f/6//D/8P8HAA8ADQAIAOX/GwBIAMv+BQD8/w8ADgD8/+r/HQD7//b//f+8//b/EgD6////DQAJAA0ABwDy/wwA9v8EAPX/CgD7/+//DQD4/wMA2P/Z/w8A/v/1////AQASAPH/+f/y//b/3v/r/xAAEAAAAID/CQAPAA0A+P8LAP7/BQAJAAsAIgD4/xMA9//9/xUACQABAAIAN/8PAMH/7P8NANP/+P/w/wcA8f8+AAwA9f/z/xEA/v8QAAQADQDs//X//P/4/yMA9P8BAOv/ZQD+/wMABAAEAPr/CAACACIAEQBKAAcA3/8GACEANQDy/wYA5v8cAP7/BAAhAOT//P8NAAcA8P8MAP3/cP/t/x8AGwAMADkA9f/c/wgAAwD0/wwAAQABAPX/AgDv/wgAFwAJABQA4/8AACcAEQAKABAADwADAAcA6/8DAO7/EAAHACoAGgAIAAwA+v8NAAUA+//8//X/EwABABgADwAGAAEA+v8iAP//GQAJAPz/7v8EAAMAfwD1/y0AFQDY/+//6P/7/w0ADQAhAAEA2v/0//7/EgDd/xQAGgADALj/+v/3/wMABgAY/8b/+v8WAOX//f8CAOH/5//5//3/EgDu/wwA3/8IAPj/RQDi/xoAFAD+//7/BgCN/x0AWgARAAkAHAD+/+z/6/8X/woA6/8MAAEA7P/2/wEACAANAP3/4/8VABAAMP8HAPz/FgAdAAEA8v8bAAoA8P8RAA0AHgDy//X//P8HAAUA9v8QAPP/AQDz//f/+f8HAOj/+P8VACT/BgAHANf/DwD3//n/8f/6/xcA2v/k/+P/8f/y//7/CQACAPr/gP8VABMASADx/w0ABgAQAAUA/f8ZAO//+f8HAP7/GgD7//3/CgD2/wwAv//u/wsA2//9/wIACwDn/xIA+/8KAPT/HwALABUA8/8EAPb////4//L/IwDc/wkAAAATAPb//f/y//j/+v8BAAEAAgAUAEwA8v/o/wIA+v/n/wEA///h/w8ACQD9/7f/4f8xABUABgD0/////v9x/wUAAQAZAAsANwDv/+D/CgD9/xwA8//7/xAAEAASAO//9v8SAPj/CgDz////AQATAAgADwATABIABgDk/wgA7/8HAA4AIQAOAP7//v8CAO//CAD5/9/+4P8KAAIAFQAFAAAABAAQAB0ACAAAABgA+f8LAAEACAB3AO7/GAARANv/8//c/wEACgBZACQA+//m//H/BwASAOv/FgAVAPf/vf/o//j/+P8FACr/xP/4/yEAPAAJABIAzv8LABcACQAHALf/DADh/w4A9P9LAAEAFgASAPj/+/8LAIb/GABcAAQACAAlAAIA7P8JACD/CAApAAMAIwDv//H//f/3/xMAMgDq/xkABQAB/woACAACABYAAwDs/xYA/v/z/x4ADgADABsA9f/s/wIA8f/w/wcA3//7//3/BAD6/xYA4P/9/xYADQALAAQA1P8NAAUA9v/z//r/KADS//z/7v/x//n/AwARAAsA9P+B/wQADwAUAN//CQAAAAoADAAPABAA9P8fAOH/9f8aAPf/AAAGAO7/BQDE/+//EQDd////9/8JAPL//P8OAAoA9/8SABYADAADAAoA8//9//n/9/8jAOP////8/xAABAACAAEACgD2/xAA/P/5/xIATgD8/8P/AQDq/y4ABAD6/+H/+f8JAPv/BwDo//f/DQAAAOz/+v/9/2z/8f8VAAQACwA8AAAA3//m//b/8/8BAP3/CQAaAPn/CgALAA8A+/8PAAEACAAiABMABAATAAQA+/8FAO//9P/t/wcACAAoAA0ABgAAAAYA7v8FAPz/DwDu/woA/v8ZAAwA6f/9/+D/HwD6/9j/CwAQAAIA9f8EAIcA+P8JAAUA3f/q/9H/AAAFAP3/HwD0/9r/6/8EABcA7f8OABYA7/+4/+7/AAAEAEH/K//F//n/HgD/////DADe////5v8LAPv/6/8MAN7/DwD0/0gA8//u/w8A7P/a/wwAiP8mAFsABQAKACAAAwDx/xEAIv8MAOj//f/b/+z/9//6/wUAGAAIAPL/FgARACH/DwAbABoA//8GAPP/CgACAPr/GAAXAOn/4v8EAOv/9P/9//r/EQD7//j/+v8GAPj/DADe//j/EwAaAB0ADgDS/wYAxv/6//T//P8XAOT/5P/2//H/BQD9/wEA6v/r/4D/CwAPAPv/CgAMAAMAGgAQAAkAEAAwAAkACADz/xcA9//9//v/7/8PAMD/9f8SANr/6P/7/wYA6f8iAA0ABQD8/yQAFgASAA4ADgD+/+//+v/c/yIA2v8YAPv/EgD1//T/DAAUAPX/DAD0/wUACABMAAUA7v8EAAEA5f/+//H/5v8JABAA9v8TAOP///8BAP3/8P/4////af/6//b/DgAOAD4AHQDf/wUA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GgAbAAIADAD0//P/8/8PAAEABgD7//H/9//z//b/8v/+/xwAIQAIAAQA+v8HAPr/DgADAPv/i//w//j/IAAOAAMA+v8WABkAGQD4/xEA6f/m//f/4/98APD/BQAFANv/8//8//3/DQALAB8A+v8AAO7/BwAQAPb/FAARAPT/uP/0/93/AADv/zr/yP/9/yIA6v///xIA1////+//CAD7//j/CwDa/woA+/9HAP3/AQAWAPv/CQALAIb/HwBYAAUAEQAiAP//8v8QACD/CwD2//r/BwDy//z/AgD//yIA5P/3/xcAAQA0/xAABAAWAA8ABQDs/xwACgD3/xYADAAfAPr////+//T/+////w4A8//+/wEADAD7/xAA3f/x/xMAG/8HAAMAz//6/+7/+////wUAKQD9//b/+f/6//7/AAAOAAgA7v+I//H/DwDl/+n/BgD4/w8ACwAPABsA5/8RAPb/9P8ZAP3/AgAMAPH/BwC0/w4ADwDX/wcA/P8HANn/BAAJAAwA9P8aACcAEwAGAAUA5//p/wIA8v8fAPH/8//0/wwA+v/t/wsABgD2/xMA+P8PAPX/SgD7/9z//f8GAEUACgDg//L/DAAEAO3/BQDd/wcACAD2/+//+/8AAHf/CAD4/xAACAA0AOP/3v8PAPf/DQAAAPj/CAAkAAIAJgD2/+7/MQARAO7/GAAqABQAAwAYAP3/DQAKAPP/BADq//T/GwAeABIA+//5/xQA/f8IAP7/1P/y//P//P8RAP7////5/1gAFwAIAAoAHwA5AAAA8P8IAHsA7v8ZAPn/3f/r/6b///8LAE8AGwD+/83/5f8LABAA5P8QABEA9v+v//X/+v8FABkALf/E//X/HQAeAAsAHADc/wAA9f8OAP//6/8OANn/DQAQAEYA/P8DAA8A5//4/wYAiP8oAGAA7f8RACsAAgD3/xEAPv8NABAAJgAQAO7/4P/3/wUAFAAqAO3/EgAPAAT/EACk/+j/DQD//+//GAD+//f/FwATAPr/AgD8/8r/9//v/wUAHQDk//r/AAAIAPf/FgDQ//P/FQAVAAsABwDb////6//w/+v/8v8XANP/8f////b/6f8KABUA9P/q/4L/EwARAP7/9v8LAAEABQAMAA4AIgDU/wgABgDo/xgA+f8AABoA9/8FAL//3f8LANv/EQAHAAwA8P8TAPj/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7P8dAA4AfgDm/xQA+//W/+f/3//8/wQAEQAaACUA+f/4/+z/CADp/woAFQD+/8b/DgD9/wYA8P8d/87/+f/x/+P/CwAWAAEAAAD6/7v/GADz//3/3v8SAB4ASADx//n/EgD8//H/CgCS/xAAZQAEANj/BQD+/93/4/8W/wUA9f8CAPP/4/8OAAEABwALAAcA5v8aANT/J/8sAPv/GQDw//X/9f/u//j/+P8hAP//8f/+//j/7v8EAPL/EAAZAPL/+//Q//7//v8KANP/BwCl//v/DwDLAPD/BQD0//H/8P/2/0IAMQDr/+P/+f/w//j/GgAKAOL/k/8UABcAGQAFAMn/+P8RAAwAEwA6APH/IAA/APb/7f/0//3/FADu/wUAqv/3/w0A7v8cAA8ADAD7//j/CQAGAPX/EgAJACMAyf8PAPb/CgDw/+v/HQDf/wIA+v/p//j/CQAaABMABQAFAP7/FAAQAEsAAgDr/wwA7//e//7/9f/X/wsACgADAP//3/8GABQABADd/wQANgB6//P/EQAEAAwANADy/9j/IwDr/xAA+P/9/wUACv8KAPf/1f8QAAUAEgABAPT/+v8TAA4AEgANAO7/BAACABAA6f/9/woAEAAyAPH/BQCd/xYAFQDy/wIA+v8DAAIAEAACAAkA///y/yMAcv8RABAA3//9/w8A8f98APf//f/8/9r//P/4//P/AAD2/2T/6//1/wQAJgADAPv/HwASAAQAyf/M//T/AADv/x3/y//7/xkAFwD8//X/tP/5/xYAyP8bAOH/7v/N//b/GgBRAAUACwASAPX/9v8HAJj/0v9pAAsACQAHAPz/4v8oABf/DQD///3/BADj/+b//v///xcAAgDm/yUALABS//H/+v/u/xYA8v/r/wIAGQDt/wIAEgA5AAoA9v/t/xcA7f8NABsA8/8MAAwA+P/u/xMA9P/1/x4A9P8TAP7/8f///woA9P/5//D/KQD5/wQAtv/y/+//+//9/wYA/v+M/wMAGADF/9P/zf/7/x8A0/8aADEA9//9//3/9v/3/xAAAADq//7/AwCt/+b/BwDn//b/9v8KAO//CgD8/ygA6P8PABAAHQAUAAAA7P/2/+7/3v8kAPL/CAD1/wgABAAEAA4AAQAFABYA9f8CABkASQACAN//BwArAPr////2/9z/7v8JAPv/FQDk//r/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/v/r//j/BwCw/+r/BQDp/+7/4v8DAOz/DQD3//n/6/8RABEAHwAOAPv/8//z//P/3v8eAPf/CgDx/xoA//8BAPL//v8DABsA/f8CABwASgD//+b/CwAzAP//9//4/9r/AQD1////DgDg//f/FgAXAPX/+//2/3P/8/8aABEAEAA3APr/+v8OAAUA+v8JAPb///+a/w0A9v/w/w4AEgAPAOf/9f8PAN7/BAADABsAFgALAOX/BAD9/wUAIQATADEA+v8CAPv/6v8EAPT/9f/w/wgABgAFAAUAs/8LABQAKAAjAAIACQD4/+r/BAAYAHwA6/8jAA4A2P/d/9z/9v8BABsAIQD///H//v/s/wYA5/8UABUA+v/H/xEABAAHAPD/Of/N//b/IQDr/woA9//9/wIAAQABABUA+/8MANb/DgDv/0sA+f8EAP//CADw/wkAlv8WAGUAEgAFAAoA///j/wQAIf8EAAIADwD0/+7/BAAHABMACAALAOb/HwDa/0//CwAAABwAeQD2/+///v/4//v/GgDo/9b/DwD3//T/BQADAA0ADgD2/xAA8//f/wMABADU//n/BQD9/4gALADM/wEA+v///+//9f9EADkA4P/N//P/7P/1/x8ADgDr/4v/FQAUACMABADa//r/BwALAA0AGwDw/woAggD7/wIA9v/5/xAA5v/+/7D/7/8MAOf/BAARAP3/4f/5/wYACQD5/xgACAAZAPj/HAD8//7/+v/s/xoA4P///xgA+P/9/woAFAAaAAEAzv8BACgAHABMAAQA8v8KAOj/1v/s/w0A3/8TAAEABAAIAOP/BwAdAAoA5f/9/wEAfP/1//3/y/8CAC8A9v/U/yEA9P8SAMj/AAARAOP/CQD4/+7/EADo/wkABAD5/xMAGwADABcAHAAAAAIA7/8EAO7/7/8aABEAGgALAAUA/f8YABgA7P8JAO//AgD+/wAACAALAA4A9v8lAD3/JgANAOP/EQDo/wAAewD1/wIAEQDZ/wgA9f8GAAUA+v9p//L/3//9/xUABwBaABcAFADx/8v/xf8jAO//+v8r/8v/9f8gAAAA/f8BAK3/+f8QAPv/CADW/wQAzf///xcATQACABEAGwAHAPv/BACS/wcAZQABAAgADwACAOH/CwAg/wkA9//s/wgA9f/t/wcA6P8SABEA5P8mACYAEf8DAP3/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9//x/w8A+P8TABQA5f8xABMA6P/8//z/EAAZAPP/5P9BAAEACAAOAP//9/8CAAEADgAEANP/CgAyAOj////+/wsAAwAlAA8A//8YAAcADwAQAAgA/P8EAO7/BAALABIARAC3/9n/CwDg//L/BgASANb/EAATAPn/HQDr/wYA/P8KAAkA/P9TAO3/CgAJAP//Gf8CAEUAxf7x/+7/HgAPABUAyP8UABgAGQDz//j/HAD1//P/GwDw/xMADQAKAOn/DwAgAO//LwDr/wkA+f8NAO3/5f8PABUAEAAfAAsACgDZ/xYAAADi/xEA9v/4/9T/BgA8AAIAEADr////zP8LACoAEADy//r//f8eABYAKgAZAAQAp//n/7v/CgDz/wcACwAyAP7/DgABAOr/0/8RABQAEADj//H/HwATAP7/CwAvAPH/GAABAPj/3v/o/xkAPwBHAPf/CgAEAN//EQDo/wEA9f8OABEAFgADAAgA/v/y/0cACQD//woA8f/v/w4AFQDOAA0ANAAcALv/5/8EANT/4P/5/yQA9P/o/+r//f8TAN3//f87APb/o//P/93/FADW/y8APQD//yoA/f8TABEAt//1/w4A8f/4//T/CgDH/xMA/P8fABEABAANAAwAAwAVAAoAJABo/zEAAgAgAPD/4f8SAMP/BQDn/wwA6//8/+D/GgAUABoAEwDl/zEADgD6////8f8MABoA7//k/z0ACwAIABgABQD4/wcADQA0APL/wv8GADEA5f/8//7/EwD7/yYACgDu/xoADQAQAA4ACwD+/wAA4v/6/xIAHwBBAL7/+v8KAOT/DAAJABAA1/8OABAA+/8UAO7/BADx/xsABQALAE4A6f/9/wUA+P9A////QwDy/+//7/8fABgADgDQ/x8AGAAYAPf/8v8fAP//+P8eAPj/HgAIAAcA6P8KADQA7f8wAP3/BQDz/xkA+P/O/7X/IQAMAB8AAgATANX/FgABAOD/FQD4/93/3//5/zcAGgARAOj/EADL/woAIQAQAOv/+f/+/x4ABgAmABQAFAC1/+j/v/8NAP///f8JADUA+/8QAAwA9P/S/xwACgARAO7/9v8hABAA/v8MABUA6f8bAAYA/v/j/+X/FgBAAEAA+P/7/wIA6f8UAOb/8v/0/2b+DAAZAAoAAAD5/9D/RgAIAA8AGQD7//D/BAARAM4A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yP////v/BgAIAPv/GAALAAgABADs/yoABwAUAPv/8/8SAP//GAACACIA5v9IAO//+//0/wAAKwA1ABAABwAQAAIA9P86ALP//P/w/yIADgAcACoABQAlABEAdwDM//7/HQD9//j/EwAVANj/3v8FABgA8//r/ycA6//9//3/OQDq/+f/+/8cAP7/+f8cAHwA8/9s/9P/9P8QAO//0f85APf/SAD//0kAHACR/9//FQDb/yUA9f/6/7v/AQAkADUA9/8RABAAIwD6/xMAtv8xAA0ABwAPAB8ACACo/xEAsv8TAOH/FADU/9n/+f///wQADgDr/6X/MwABAEwABQAEAPr/CADq//P/8v/6/+z/IgABAAYA/P/3/+3/9v/Y/xsAUADb/x4A6/8KAPr/FQDn/+v/GgDq/wMA+//v/+r/9//j//L/8f8OAEUA///r/+D/8v/6/wMAHQDN//f/GQAtAAYAGwAOAPv/HwAMABsANADP/x0AAgDp/5L/BgADAPz/AwAIADEAFgAEABMADwATAAgA5f/9/w8ADwD7/yIAJQAnAAIACQDg/zEAAADs/08A8v/4/wQABwAHAP3/HQA5AB8AQAD4//3/OQA2AN7/v/9AAPP/8f8mABMA5f8SAAMA9v8KAKz/BwAbACQA7P/f/9T/p//x/+7/DgA1AC0AAADK/wsA7/8TAA0A+P8cAAcADAANAOP/KAAIABMA+v/2//7/FwAOAAcAGQDa/0AACQDy//L/FAA3AC4A9/8DAAgABQD1/0YAqf////j/HgAQAB0AKQD6/wYABACCAMT/BQAaAAAA/f8WABMA3//d/wsAGQD6//D/FgD4//z/+v8vAO//4P/9/xoASwASABUAfwDq/2b/2P/h/xgA4/+n/z0A9f9GAPL/GgAeAI//1v8NANz/IgDt/wQAuf/+/ysANAAHABEAFAAdACkAEACx/yEAEgDz//f/DQDs/67/FQCy/xYA3f8NANT/3f/7////DQACAP//u/9AAAQAVgAEAP3/BgAbAOX/4v/w//f/5/8cABcAJQAAAPX//P/9/9X/HgBRAMf/CwD7/wwA6v8CAPH/6P8ZAO7/CgAAAPX/4f/v/+D/5//s/9H/RgATAOP/9//3//3/+v8XANb/AwAdACMACAAVAAEA+P8sAAAA9/88AMr/GQAMAOf/kP/7/xMA+P8GAA8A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AQAFAP//DgALAP//7f/q/xoACwD8/wcA9f////j/9/+k/wAACAAOAAAABwDn/wEADgACABMADwADAOb/9P8DAET+7f8RAHn/CgABAAIA5//9//j/BwD2/+//AQACAP7/z//7//7/7f/h/wsA/P8GAPH/+f/x/xMA/P/3/9n/DgDv/xYAOv/8//n/BgAAAPz//v8OAPL/AAAVABUA+f8OAPL/CQD1/wAA+P8qAPr/FQD0/83/GQCi//r/DQAHAA0ACgD2//j+7//+//X/CADj////CwD7/wcA/v////X/9P/5/w0ADQAOAAIA0f/8/w7/AgAAAAwACQD3//H//P8DAAAAfv8MAP3/HQAMAP7/7v8AAP7/+/8DAP3/AQDz/wEA0f4EAPr/EAD3//P/HQC7/v3//f8DAPn/0P/6/xUADAAOAP3/5P/6/wcA6v8HAAcABgALAPT/CAD4/9j////u//7/+P/x/woACgD2/wIA7f/+//v/9/8PAPv/9/+p////AwAAAAMABwASAP7/CAAMALj/7v8GAPL+AgD+//v/BwACAPP/9P+6/wAACQD+/wEA//////n/BAACAAAA+P///xEANP/+//3/BwAAAOr//f8ZABUAAQACAAcAFAD2//z/+P/7//T/AgAMAPb/BACc/wQA///2/wgA+v/6/+j/EQAIAAIA//8SAA0AAQDt/+r/FAAAABUACwDu/wIAMP/8/9b/+v8CAAEACAAEAO3/AQAFAAYADQAIAAIA8P/0////j//y/xUA9v8FAPz/AQDd//f/BAAFAPf/7v/9/wAA+f/1/wMA8//y//X/BwD6/wYA9/8CAPv/9f8KAPX/Hv8RAPn/+f/7/+D//f8KAAUADgD5/wMA8v8DAAQAFgD4/w4A9/8LAPj/EwD8/wUAAwALABMA0/8aAOf/8/8EAAsADwAPAPT/5v76/wUA/f8LAOL/9v8JAO//+f8HAAYA9//3/wMADQD+/w8ACAAyAPb/T/8HAAoADQATAAAA8P/d//r/CgDX/w4A//8bAAUABAABAAMA/P8AAAsA+//+/wEADgBk/wMA9P8OAPL/+P8EAAcA/f/0/wIA/P/B//v/FgAPABUABQD1//r/BwDq////DgAFAAAA9f8FAP3/sv/x/+n/9//x/+f/DAAEAAIABADw////+v/6/wYA+v/0//7/AgD//wcA9P8VABwABgBd/wsA5P/v//r/s/79//f/DQAHAAEA+v8BAOf///8GAAIABgAeAAAA/f8GAP///v8CABoAEgC+//f/r/8NAAMA7f8FAA8AGQD1/wsABAANAPb/+P/2/wAABQAJABUAAQD//3r//f/+//j/9P/6/wQA8v/8////BQD5/xAADAD+/+7/4/8MAA0A7f8HAOr/CQD7//r/3f////v/+/8LAAIA7/8KAAEABQAJABEAAAD2/+v/9v/m//j/CwD4/w4A/P8AAOH///8FAAkA8P////3//f/2/+j//v/d/+3/+v8PAP3/AwDz//r/9//v/wgA9P88ABAA9P8XAPr/vv/9/wkABwAJAPX/BgDs//r/DwAJAPP/DwD3/w8A6P8DAPn/AQD1/wAA/f8EABIA0P/y/wQAEAAQAAgA9v/c/vb////7/w8AxP/1/wsA9P/7/xAABAAIAPf///8DAPf/GAAEANf///9O/wIAAQAMAA8A+v/0/9b/AQACAAQABgD7/xUAFQADAP///P8AAAAADQD8/wAA/v8NAGH//P/z/w4AAAAEAP3/+P8AAPz/BQAIAOT/GAASAAgAAgAEAAIAAwAIAPb/AAAKAA4ACADr/wYAAgBC/wcA+P/6//X/4/8OAAUA/f/+//L/AAD1//7/BwD6/+z/EwAEAPL/AQCN/xIACgD1//D/DwDp//H/+/++/gMAjv8BAAIAAwD0/wcA8//+/wEA+f/5//f//f/7/wAA9f8FAAgA4P8TAAYA+/9m/woABwDz/wsABAAeAO7/CwAPAP///f8BAPv///////7/EwAEAAkAZ//x//T/+P/3/wAAAgDw//T/BAD6/+7/DwABAAQA4P/v/w0A+f/7/gcA8f8OAP///f/0/wIA+//2/xYABAD2/xUA9f/+/wgABgADAAUA8P/3/wgA8v8MAPr//v8BAP//4f/9/wcAAQD1//7/AADz//P/+v/4/8n/9f8BAA0AAAAEAPf/BAD6/8D/+//z/xQAEAD2/+z/AgDb/wMAEwD6/wIA8v8FAOr/+/8TAAYABAATAPr/CgDw/wMA/f8DAPb//v8GANz/AgA0APb///8EAA4ADADz//L//P8EAPv/FwCl/+7/BgDh//P/CAAFAAsA//8GAPj/7/8SAAYA1P/7//T/AAD7/wwA/f8AAO//3/8CAPj/FAAFAPf/CgAFABQA9P8HAAAA+P8DAPn/CgD8/wIAcf8AAOz/DQAQAPv//v/2//z/7/8GAAgAz/8hAA0ADAD9/wMAAgAAAPz/9v/7/xAAEQABAOn/CwD+/zb/CQD4//r/9//g/w8AAQD6//T/7/8CAPH/AwAGAPn/5P9GAP7/8P8FACr/EwATAO7/7P8NAPT/8P/////+CAAEAPr/BQABAO//BADp/wEA/f/6//r//v/+//n//v/1/wgABgDd/xAAFgAHAGH/CAD//+//DwACABoA6P8CAAsAAwD//wMA+P///wYABQAaAAQA9P8v/+7/7f/x//P///8EAPr/7/8EAPv/6f8NAPn/AgCk//H/DQD7/+D+BADy/woA+//8/+L/AwD3//L/CwD7//b/GQDs/wIA///9/wEAEADx/+//EgD2/wQA8v/9/wAA/P/h/+3//v8RAPP/BQD9//z/9f/4/+z/xP/5////CgD5/wEA+f8FAPn/l//s/wYA3/8JAPj/DgAMAPv/BQAMAPj/7v/3/wkA5f/5/xAA//8DABAA9P8OAPL//P/6//f/7//4//z/PgADAGb/9f8CAAUADgAFAPP/NwD5//3/9/8SAIL/8P8GAJL/8/8NAAUADAAAAAIA9v/x/xoABAC0//X/IAD3//r/BgAMAPr/8P/t//z/AAAUAAQA/f8DABYAAwDy/wgA9f/x/wcAGAD6//L/AABB//j/+P8PAO3/8v/3//z+BgAPANH/AQCA/xEA//8UABAADQB0//X/7//3/wsAAwAEAPf/8v8FAAEAGQDl//L/BAALAAwADgACAAEA9v/n//z/8v/m//7/MQDv/3D/9//l//r/BwDI/x4AIQAGAA0Azv78/+b/EAD4//X/4P8FAAUA9P95/4//DgAKAAAACQDB//3//f8AAPv/AgD0/+r/GgCS/woA3/9x/9j/1v/E/xwAHgAMAP7/8P/w/wsAAADA/xAAAQAEABAA4f8DAAUA+P8QAO3/9f8ZAP7//P8gAAIA8P/5/wcABAD3/9r///8DAAsAM/8RAP3/2P/6//T/ov8JAAMA8//6//b/6f8lABcA/f8IAB4A+//h//7/7f8BAPT/BAD0/xQAAQAfAOv/N//u/+//8f////f/AQD0/6P/M/8OAPn/7v8WANj/GgD+/wYA/f8cAPP//v/n/wQA+P8EABkAFgD+/wMA6v8AAO7/FQD0/wQA9P8fAAEADwDx/w0A+v/0/wAAAwD8/wsA1P+H/xQAmf/8/xwACQAOAAIACAB1//D/BgDs//n/0f8GAAAA+v/3/+H/CAAKANv/BAAhAP//LgADAAj/+P+h//L/9P8NABIA6P/x////BwAYACL/AAACAPD/GQD2//b/BAADAOj//v/j//f/8f/i/xb//v/5/wsA7P////X/8P4GACoAv/8EAJL/AgALABMADAATAHz/8f///wEACAADAAsAEAD8/wgA/f8aAPf/9v8BABAADQANAAQA+v/0/+///f/1/+3/CwAjAAIAfv/8/97//P8IAN7/EQAQAA0AFgDe/vv/9v8IAPr/8v/4/wMACQD8/3/+j//+//T/+/8JANf/+/8CAAoA/v8CAOz/4v8XAIf/CQDh/63/0f/Y/9T/1/8fAAgAAwDy//j//f8FAAMACgDk/wEAFADl/wsAAwAxABsA9f/+//7/9//y/////v/5//b/BgAGAPj/2v/6/wUACwCa/xAAAABb//r/6f+S/wUABAAQAAIA+v/s/xMAEAD7//n/DwD9/+f//P/1/9//7f8QAPT/CQAAACIA7f8z//H/8P/p//7/+f/0/93/s/92/w4A8v/0/xUA6P8fAPv/9//3/xwA+//+/9f////z/+f/AwAPAPn/FgDp/+r/9f8UAPr/8P/9/x8A//8IAAIABwD7//z/+/8LAAEAEADn/w3/FQDX//v/CQAIAA0ABwAFAIv/6P8BAOr//v+n//z/BwAFAP//5v8IAAQA6v/3/xQAKwAhAAIAa//8/6z/+/8DABEAHgD5//H/BAAHAP//Gv8BAPn/8v8XAPv/CAAHAAEA///w/+f/BQDh//P/Af8BAP3/CgDt/wEA9//K/gQA/f+x//n/LP/1/woADAAXAAwAjf/z//7/9f8JAAcABAD/////AQD0/xUAAwD0//r/DQALAAsAAAD7//b/8v8BAP7//P8MABUA9P9j/+7/7f8AABEA8f8gAAcADwAKAPj++v8GAP7//f/2//H/BAADAPH/nf+F/////f8AAAYA7P/8/wAABAD+/wAA7v/2/xMAhv8KAPf/yf/S/+L/2f/N/yAAAwD+//b/CwD2//7/AgAHAOL/AQABAOz/BQD8/+3/AAD0//r/+f8AAO//EAD4//L/DQAQAAYA+//s/wsAEAAMAOf/DAD4/+z/AADs/5L/AgAQAAkABgAMAOL/AAATAPz/CgAQAP7/1f/9//H/Q//s/wYA+f/4/wQAEADs/+/++v8JAPP/8//1/wAA7/+Z/8v/CgDu/+X/BwD3/w0A9//t/wgAFwD8//z/7P8IAPP/DQAQAAUA+P/6/yYA8//8/xMAAADs/wUAHwD8/w8A4/8GAPr//v/6/xoA9v8VAP3/1P8VAJH/+v8LAA0ADQALAAIAXv/p//3/7v8BANz/+/8OAAsA+//z/wUA+P/v//T/IwAOABQA/P8i/wMAfP8EAP7/CwD9//j/9v8AAAQAAQDd/gsA+v8LABEA/P+RAAMA///5//P/8f8FANr/AgAN/wQAAgALAPf/9P8CAN3+AAD0//T/8/+6/+//GAAIAAsAAQDc//r/4//z/wwACQAGAAAA/f8JAO//BAAJAPP//f8QAAcACQD+//v/AgD3//7///8DABAACAAIAG3/+v8BAAYADwAEABAAAgAOAAkAoP/3/wUArf/+/wYADQAGAAgA+f/V/5X//P8IAAEAAwABAP7/CwADAAIA+f/0//T/EACX/wgA+v/v/+b/5P/p/+7/HQADAPj/9f8gAPT/+//8/wMA4v8EAAUA9f/7/+v/AwAFAPj/FwD5//v/6P8NAP//+f8GAA4AEQD///D/CwAKABIAEwAKAPr/+f/4//D/o//+/wgAEQAJAAkA6v/9/wsAAAARAAoAAQDx//3///8I/+7/GQC8/wYA+v8CAOv/sf/9/xIA7v/s/wEA8P/5/93/9v/7//L/2/8MAAIABADz//7/+P8UAAkA8v/g/xIA6v/2/xMA+P/2/wIA9P/j////EQAHAAUACAARAPr/DwDq/wsA3f8KAPf/JQAHABUA8/+s/xcA3v/8/wsACQAOABUA/P8M/+//+v/u/wcA6P/5/xAABwAFAP//AADt//P//P8dAAgAEAD//+P/+f+A/wgABgALAPr/+f/3//v/BAAKAGL/CAD6/wcABQAMAP//+v/9//3/9//3/wYA6/8oAP7/CAD9/wsA8P/0/woAtP///+//9v/1/6n/9f8YAP//IQADAPH/+//t//H/AAAOAAEABQD3/wQA8v/u//X/8//7//f//P8JAAYA9f/7//D/+/////z/FQAAAPf/lv/0/wcACAAKABUAGAAFAPP/BwDM//X/+v8R//v/DQD1/wgABgD7//H/qv/9/wkAAQAMAPz///8AAP///v/9//b/KAASAK//AwDo/wAA9P/r//f/AgAZAPr/CgD9/xIA9f/4//n/AAD1/wQADwD//wQAu//6/wMA/f8KAPn//v/u/wYAAQADAAMAFQANAPv/8/8BABIACAALAAwA7/8IAKH/9v/G//3/AwACAAIAAgDx//j/BAAHAAwAGQD9//L/9P/1/3b/8v8ZAAIACgAEAPn/5/8dAAgA///x//X//f/5//f/AQD8/+3/7v/r/wMAAQD+//D//v8GAP7/DgD6/+X/FgDx/x0ABwDW//f/9f8EAP3///8IAPz/CwAQAAgA9v8LAPH/DwDE/wcA9P8UAPn/AQASAOn/FQDN//j/CQAHAA8ADgDy/+v+8P/3//j/CADk//L/CgD+/wIABwACAP7/+P/5/w0A+f8QAAIA+f/9/2j/CQABAAgA7v/7//f/5P8FAAAA2v8MAPX/HQAWAAQA/f/8//j/AQACAPj/AQAEABYACwAHAPf/DQD4/wAA+f8NAPv/+/////b/7f8DACIA//8TAAMA+f/9/+j/8P/9/xIACAAGAPX/AQD7/83/6P/6//r/CwDu/woA///9////9P////7/+v8LAPv/9v+0//b///8IAPH/FQANAAIAxP8IAOn/9P/8/+T+/P8GAAUABgAHAAUAAQDt//z/AAADAP3/KwD///n/BwD4/wAA9v/l/xMA2////7//AgAAAPj/AgAEAB4A8/8NABAABQD1//r//P8CAAQACwATAAwAAwCH//L//P/5/wgA+//7//L///8DAAIA+/8WABAA/v/o//f/EAAMAOj/AwDt/wcABQD4/+b/+////wEACAALAPP//v8AAAUABAAGAP//+f/3//z/5P/x/xwA//8FAPb/AQDj//b/BQANAOf/+v8BAPv/+P/2//b/zP/w//3//v//////8//6//r/2v8JAPz//f8UAOz/8v/+/63/+v8PAPz/GgAFAAQA9P8CABcA+//4/wkA7f8QANf/EAD4/wYA+//7//b/2P8QACcA9P8FAAMADgAEAO7/ff/w//v/9v8MANH/8v8LAPn//f8QAAYACQABAAEABADv/w8ABQAiAAQAwf8DAAcACwATAP//8/+CAAIAAwADAAgA+/8TAAEACwD6//z/CwD8/wwA+/8EAAIAGQDv//r/9f8NABEAHADl//b//f/y/woAAQDh/wwAFQD//wgAAwD//wMADgDz//b/EwAHAAQA8v8DAP3/ev/l//j/8/8BAOb/CwAKAPr/+P/x/wMA/f///wEA+P/t/6n/8P/1/wQAjf8WAA8A8f/3/wgA9v/1//r/+f79/6n/9v8EAAMA+/8HAPP//v/9//7/9//+////+/8GAPT////8/+H/EwAHAPz/fv8BAAwA/f8JAAUAHADu/xAAHAD4//v/+//+/woADAADABYAEwAAAF//6P/x//j/8v/9/wMA9P/1/wAA/P/y/xAABAD//9D/7P8OAAAAnv8HAPH/DgD9//j/BAAGAPv/9/8RAP//8v8OAP///P8CAAgA/v/7//b/7v8DAPP/CwD6/wQA/v///+P/+/8DAAwA8P8FAP7/AADz/wMA/P+w//T/AgD/////AQD3//b/+f/N/wYA/v/4/xIA8f8LAP7/yv8DAA4A9f/6/wMABgDm//7/BAD6//b/CwDx/xAA7P/2//z//v/w//b///8qAAIAdP/1/wwAAwAOAAQA9f/p//n////4/xEANv/0/woA4v/9/w4ABAAMAAIA///8/+//DQACAO7/AQDp//3//f8KAAYA///6/9z/AQAAAAwAAQD7/wUAEAAKAPv/AQAOAPn/CQD0//X/AAAMAIP//f/t/w0A+/8oAPL/9P/8/+7/CAAGAEcAHQAYAPX/AAADAAgABgADAPj/+f8RABAAFQDw/wwA//8u/w4A+v/0//j/4f8OAP7//P/8/+z////y/wAA/v/1/+r/pf8EAPn/BQAp/xcABADy//v/EQD0//T/9//p/gQAEgD0/wIABwD3/wgA///8//7/+v/3/wMAAQD+/wsA9P8AAAUA3v8VABkABABb/wIAEAD8/w8AAQAcAOj/DgAXAAYA///+//r//f8UAAoAFgAVAPv/VP/p/+z/9v/9//7/AgD2/+//AgD9/+7/BwD8/wQArv/r/woA/P/q/gMA7v8SAPv//v8aAAMA+v/0/xkA/P/3/xIA+/8AAAAA/f8AAPz/9P/3/w8A9P8OAPX////8//z/4v/o//z/AwDs////AQD2//L/CAD6/7X/9v8IAAEA+/8AAPT//f/3/2n//v/+/+j/FADz/+3/CAD4/wQAEwD0/+L/+v8KAOX/+P8VAPj/BgANAPj/CwDz//P/+/8AAO7/+P/5/87/AACU//T///8HABAAAwDy/z0A+/8EAPD/EQDA//L/BQCD//T/EAABABMAAAAFAPn/7v8QAAMA7//8//7/+//+/w0AAQD///T/+v/5//v/CwAGAP//BwAMAAoA8////w4A/v8FABQA8v/z/wwASP/5//b/DwD7/5r/+v8V/wsABADo//r/xv8BAAcACgAQAP7/lf/w/wUA/f8KAAIA/v8AAAYABQD6/xEA+P/9////DQASAAkA7//2/+3/4v/4//D/1////zIAAQBj/+j/3//+/xEAx/8FABMAEwABAAj///8GABgA+v8AANj/+/8LAP3/d/+G/wUAAwAAAPn/t//4/wMAAgDh//z/+f/g/xUAw/8IAAQAyf/K/9L/xP/k/xUAHAALAOz/9f/4//T/1v8PAAMABQAAAN3/BQAVABIACAD5//f////w//X/4v8AAOP//P8AAAAA9/8VAAMA9/8HAMf/DQABAPH/+//o/47/AwAQAPP/9P/5//H/IwANAPr/FgAgAPz/5P/8/+r/BgD1/woAAAAIAPf/LADy/zf/9v/i/+H/AAD8/+r/r/+i/2v/EQDx/+v/DADd/xMA9P8cAP7/IAD7//7/5v/y/+b/4P8PABcA8v8NAOr/6P/1////9P8EAPT/FQD2/wEA8P8FAP7/AADx/wUAHQAYANP/Lv8ZANz/9/8SAAQAEQAGAAsAh//m/wkA9f/8//X/AwD9/wgA/P/k/woABgDq//X/yv8MABIAAACA/wMAqf/t//D/EgAPAPr/9/8GAAUAFgBF/wMA9//u/woA9//2//3/BAD8/+r/2v8IAOv/7f9B/////P8QAOT/sP/v/93+LAD5/+L//f9F//L/EQDs/xgACgCW//P//P8EAAgABgD9//7/DwADAPn/EAAKAPr///8SABQACQD7//v/5v/u//T////l/wwAJgD///T+7f/K/wAAEwDq/w0AEQAYAPr/Jf8AAPT/CQD7//n/9v8EAAYA/P9//3X/AwDb/wIA8/+7//n/AgAFAPf//P/y//f/FQDB/wwACACx/77/0//C/8//FgAaAAYA7v/+//j/8////wQA+/8KAAIA5f8GABQAJwABAPr/6P/y/wcA7//r//j/3v8BAAAABQD3/wYACQABAA4A3v8MAAgA+v/8/+b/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EQCe/9/////+/+T////1/+b/8/8LAPL/1/8FABYA+v/s//L/8f8UAPf/DAD7/wUA8//M/wsA/f/u/wYA6/8HAAcA9//8//L/IwACAPP/EgD4//P/Av/T/wAABwDt/xIABQD7/73/AQAAAPv/9v/4/vz/CgD9/wgABAD9/wUADwD4//v/CAAEACYA+v8AABUA/P/6/+v/5f8QAOn/AwDW/wIA/P/8/wQACQAeAO//CAD7/xcA8P/7//n/AQANAAsAFAANAAIAoP/p//v/9v8BAPn/DAD3//v/BgADAAMAOQARAPr/xv8AABwA4//9/wQA8f8CAPT/9v/c/////f///wAAAgDy//f/CAAEAPr/FAACAAMA8//t/+z/9/8QAAAABgD5//z/6v8KAAUA6v/r/wUA/v/p//T/EwD7/7j/+f/0//j/BgD6/+3//P8DAOT/EQD6/+T/FQDm/x0ACACn/wQA/f/y/+3/fgAIAPz/CgD4//z/9f8DANr/EAC+/wwA9/8aAO//8//7/xYADgDD//X/AgD5/xAADgDg/73/9f/z//f/CwDa/+//DAD5/wUADgAGAP7//f/5/wwA8/8GAPz/JQD//5j/CQAJAAUA///0//T/5P////n///8CAO7/FAAHAAoAAgDw/xIA//8LAAAA5P8CABoAFgALAPv/DQDy/5T/6//1//b/6v////j/PgACAAUABAD+/wMAFAABAAgA7//t/xUACAAEAPf/AQD6/7P/9v/+/+j//P/g/wgACgD3//j/6/8hAP//9f8NAO//6//E/u3/+/8EAMf/EwD8//T/9/8LAA0A+v/2/+f++P+q//L/BAAIAPj/CQAfAPj/+f8FAP7//P/6//7/BQD2/////f/Z/xMADgACAJn/BwALAAMACAAOABkA8P8YACgAAwD2//f/+/8JABAADAAUABIAAAB8/+T/9v/0/wMA9v/4//f/9f/+/wUA+v8aAAUAAADI/+//DwDn/83/BQDo/wcA/P/z/wwA/P/4//n/DwD5//P/AQD//wQA+/8WAP//AAD5//n/CAD4/xAA/P8DAAQA/P/n//r//v8IAOb/CQAAAOz/8v8LAP3/pP/x////9P/+//v/8P/u//r/0P8NAP7/2v8SAOT/9/8AANH/BgAGAO7/9f///woA5/8DAPX/+v/p/wAA5/8RANn/5//5/wMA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CwAOAAIADwDh/9//EQAEAPv/CQABAAoACgAQACgABQAOAO//NgANAPr/DgDh//f/BAABABf/2P/5/wwABQACABcAIAAZAPj/9v8HAPz//P8FABcA+v8GAMH/EQD4/9z/9/8GAAYAAADV//7//f8EAPD/6//X//P/BgAMAAUAOgAGAMX/+f/w/wEAGgD2/xkA2P/8/+n/CAD5/y8ADgAXAP///f/8/x0A6P8AABMAy/8BABcACAAAAA8A6v8HADMA+/8HAAgAIAATANL/FgD8/xkA9P/7/wsAaP8YABMA/P/7//n/6P/u/woAGAD8//3/+P8DAAkA3v/6/wsAAwC3/+7///////z/9v8OAN//3v8bAOb/pP/x/ygAxf8NAB0A9/+a/yAA9f/X/xsA9//9/xcA6/8AABQA6P8YAAUACgD3//3/AgDp/+7/7P8dAAsADQAJAO//8v/8/xIAsv/5////5P/n/9//5//+/w8Avf8NAKz/0f8UABwAAQD3//r/FQAcAB8AFgAuAP7/HgAyAPb/FQAfAP//9P8eAOv/AgD1/4P//f/E/wcA8P8EAOT/5v8GAAoA4P/e//f/7v/e/x8AAgAJAP7/6P/y/wwA+v/h/w8A/f+3/xIAEQAJAAIAEQAe/wEAq//1/+b/AAAGABIA6//9/87/0v/9/8H//f///wMA9P8SAAMAv//5/wwA+P8AAAcADQACAA8AEwADABgABgAYAAYAAQASAPL//f/v/77//v7X//r/BwAAAP//IAAsAA4A8/8ZAAkA+f/r/wcAGgDk//z/3f/t/wkAMgDh/wAABAAGAPP//f8BAC8ADADn/9P/3P8GABYABwAyAAQA2/8KAAIABwAdAO3/8f/X/xMA6//x//z/6v8KABQABAAFAPD/BgDS//3/AwDa//z/GAAGAPr//P8GAAcA1/7h/wAA8P8QAP//mP8SAPn/9v/y/+v/BwB+//7/BgAFAOb/9f/X/93/AQALAAEA+v/z/wEACADw/wAABQAaAAsADwABANj//P/i/woA/P/k/yEACgCT//D/UwDl//L/DgD3/4X/IgD3/8P/DAD0/+H/GADx//v/GADl/+///v8CAAEACwDj/+D/9v8BABwADAAKAA0ABADy/+v/EwDg//z/AwDi/+D/nf/4/83/DQCz/woA6f+Z/xMAFwDm//L/JwAeAOb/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AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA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EQABAAAAAAAHAAQA9P8OAAsAAwD9/wAADAD+//b/CQACAB4ACQAAAAkABQDh/04A8v8PAEEA3v8JAPT/+v/+/8b/BgAbAPL/DgAGAAMAAQABAFAA9P8DAAsADgD8////CQAFAAUA8f8FAP7/9/8VAAAA///6/wAABwAHAP//7v8lACQAKQABAAAAJwAIAAwA//+E//n/CwD3//r/AgDU/wMA/f/+/wQA/v/f//z/2/8CABMA8f8OABEACgAdAPz//v/T/w4AHwD3/w8AAwATAPj/BwATAF//CwAOAP3/DACa/8P/yP/u/wIABwAYACQA+f8IAPsAAQD//wUAJgAOAAoAFwAIAPv/AQARABcABQBi/+z/xP/v/6YACgD//0AADwDD/wwABgD0/wwAGAAFAAEABQAUAPX/EgDy/wAA5P/8/v////8DAAgACQD5/yoACgAwABMACwD3/wkA+P8cAP//8v/8/w0ABwDz//r/AwD+/wEAoP8PAAsA9v/v/xkABAAFAP//EwALAPD/7P8HABMAHQAVAP//CwD3/5H/y/8BACcAAAABABgABAD2/wwA///4/w0ABgACAAcA9/+GAAcABwABAAsAxf4NAPX/AAD9/wMAHgAVAAIACAAhAPX/BQDc//3/+f///wQACwADAAYAlf/v//3/CQAAABQABgATAP7//f8AAAQA///8/wwAEAABAP3/9/8IABAAAQAqAAwAv/8JAOj/CQD+/xAA4/8WACAAMgDm/wgAAwADAAgA3/8HAA0A+P8AAAIAAAD8/wIAbwDr/wIAEwDL//7/XP8BAAEAAAD5/wsA/f++/xYA/f/+/////v8PAPz/DQDu////IQD//wAAAQAnAAMAEwDy/20A/f8EAAEACQD6/9X/CwADAA4ACAAAAPv////e/wAA/v/y/w0ABgACAAkAAQAFAOf/6/8QAO7/GAAEAAsAFgD9/w4AZP/3//r/CAAHAHj/wv8qABAACgAGABwAEwD7/wQACwAFAA4AGQAkAAkACwAUAAIAFgD4/woAEgAFAHD/8v/O//j/FQD9//r/LwDdAMr/FAD8//7/EQAVAAoACgAZACYA+/8FAO3//P/s/xYA/P/6//7/+f8NAP3/CgACAAEAAwBR/vf/DAD7/y4ADQDv/woABwD+/6j/BAD3//L/BAB2/+P/AgAVAE//AwAAAA0ALAAYAA4AOf7f/wgALwAlACcA9f8hAP7/o//O//7/EwAMAP//NAAEAP//+v/x/wAADwD//xAACwD3/wYAAgARAB8AKgBt/woABAACAAMABgAZABgAAwDA/3P/EAABANf/9f9m/wQA//8NAPv/+/+d/+f////2//j/9/8HAB4A/f/8/wQAAQARAPH/CwATAAkA+P/8/wwA9P/y/woA/P8lAPr/DQAIAP3/zf8HAPT///8gAAkABAASAAEAAADm/wAAEwD//wgACwD9/wQAiwBFAAUAAgD5/wAAAAAoAAIA/P8DACsABgAFANX/GgD5/wMA//8KAAAA+/8bAPf/FgAHAAgACgD7/yUAEAAFAPv/7f4BAAkACgAEAAIA0v/4/w4AHQAIAPP/7f/7/93///81AO7/CgD//wYADAD//wMA4P8XAAoA8f85AAAABwANAP3/EACe/+T/8//5/x4AUv/J/xUAGQD6/wAAOf8dAAMA////////AgAVABEA/v8TABYACAAHAP7/DQARAOv/a//2/8r/8v/5/xQA+f8WAPb/z/8HAPr/AAArABEAAwADAAAAHAD4/wUA6P/v/77/EAD5////AAD+/8D/7/8JAAMAAwAOABgADwAJAOz/GAACANf/CwAPAPn/CADz//7//v8GAMn///8DAAYAAgD1//3/8/8qABsACwDg/+r//P/RACQACABs/w0A+//s/9X/DAAKAAUAAAA8AAkA4/8CAC8ACAARAPz/BgADAPr/EgD+/wwADQAHAHf/DQASAAMA//8AAAQADQAGAO7/FwAZAAYA6P/s/+z/AQAOAAgABADv/6f/1v8EAAIADAAOAAsAIAABAPn/CgADAP3/6v8NAP//HQD3/wAAAQAIAPf/rf8jAPj/BwAHAAkA+v/5/wcAAQACAAsAGgAJABEA9f8IAOz/BgAKAA7/BAD8//L//P/3/w8A2/8BABUAxv8CADT/DwAGAPT//v8LAP3/8/8ZAO3/7f8GAAYADAAGACEACwALAPT/AgAQAAQAKgAZAAIAGgBCAA0ABwAh//7/9v/U/wcAAAAFAAoABADg//X/4f8HABAA8f8JAAgAAAAJAPb/DQDc/yAA6P/s/wYACgAPAAQADgACAOP///8DAAYAEgCw/8r/BAD8/wIACQAeABQA+P8RAAUAFwAQAA4ADAD//xsAEQAIAAMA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OQAGAOL+AQAQAPf//f++/wIA9f82/wMA9////+z/8v/+//f/CwAgAAIAGQDy/wgA2f/3/x0A/////wMA8/8BAP3/5v/2/xsADQD+/xQA//8OACQABgDy/0n/+f8HAAgAAAAEAPz/DQD7/wcA+v/1/wsADAAIAAcA/f8pAAIABAD6/xoA/P8XAPz/1P8EAOH/CQD9/wIABQAGAPP//v/m/wMA/v8LABAACgAFAAoACgAEAOb/DgAOAMv/AwD+/wYAZQACAAgAff8GAAcABAAIAGf/xf8OAOP/BAABAAoAJwAJAPv/IwABAPv/7/4kAAoAAAAWAP3/+v8VAAkACAD8/2//9/+z//n/zP8QABQAQwAEAND/JAAEAPz/CwDf/wUAxf/9/wsA/v8MAPv//P8OABgA///8//n/wP8HAAMAGAAGAAEADAAGAAAABQD//wMAEQD0//n/BAALAAwAAwAGAPv////y//j/BwD6/wUADAAFAAcA8v8WAAsA/v/1//3/+P8LAAgACAAGAAAAmv/H//f/GwAAAAYABAAGAAUAmP8DAPX/AAANAP7/8v8cAPn+CAAHAAYADQCa/wgA+//8/wUABwAMAAEAAAD9/w0ABgD9/+P/AgD2//v/BQAHAAEA/f+S/wQA/v8MAPr/FgD2/wYA/v/+/wEADwAAAPr/DAADAAIAAAADAAUACQD3/+f///8tAAoA//8KAAEA5/9WAPr/QwD//8T/BwD8//r//f/g/woAEwDz/w0AAAAAAP7/BwA9AAAAAAAEAPn//P/8/wYABQADAP3/AwD7//H/CwACAAkA//8LAAkAAAD5//T/DgAMAAQABwABACIA//8OAPj/OP/6/xUA/v8RAP//5P8KAP7/AQAFAAMA+P/4/+T/BQD5//3/DwALAAQA/f8IAAcA8/92/wQA3//t//3/BQDo/wMACQBT/wgABgAFAAgAc//G/7EA3P8EAAUACwAbAAcA///XAP3/DwAVABwAIgACABcAAwD6//7/BAAQAAUAaf/5/7j//P/l/xIAEQBQACIA0P/W/wwAAwAKABcABwAJAAgADQAAAAIA+/8AAND/bP8EAP///v8TAA0ACQAs////LQDq/wYAAgAJAAcACwD3//n/9v8FAA0A1/8FAPb/+f8JAKb/hf8GAP7/CQALAAAABQDz/wwACAAEAO3/CwAKABIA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AgD//+X/8f/o/wEA7v/7/wEA/v8EABgABwD3/9X/3//v/6n/EgD7/wQAAAD9/wIA/f/o//n/CgACANv/HgD9//r/cgDz//D/EwBXABEAIQACAAEAmgAIAP3/BAABAPj/AAD8/wcA//8KAAoACAAJAAgA/f8oAMT//f8LAP3/2/8JAP7//P/6/wMA5/8FAOf/CAD+////DQAGAAMACwAIAAMA7/8LAAQACQD6/wcAAwD8//3/6v8lABQABQADAAkA+v/H//3/+P/6/w8AAwAXAAEABgABAPb/AQAEAB0A+v8NABUAAAD8//7/CQAKAP3/aP/4/6n/EgAGAP3/BQAFAAYAzP/5/xsA3P4CABYABAD/////9/8aAAoA2P/7/5H/BwABAA8A+f/9/woACgD9/wcA+P/5/wYABgAFAAkABgAJAAoA9f80AAQACgADAAMAPf8KAAEA+f8UAP//AAAcAOb+AwAMAAMABwAPAO3/AQACABEAFQAFAPz/iQADAML/8/8AAP7//f8CAAQA3P/3/woACQBHAAYAAAD//w0A//8DAA4AAwAXALD/z/8MAA4AAgAAAPn/CwD4//P/BAAJAPn/AwD///f/GAAAAPj/DwD3/7H/EABF/wMA/v/8//j/DAD//+r/+/8KAP3/9P8RABL/+//b/gEACAD4/wEA1/8BAPn/P//2/+j//v/Z//v/BAAAAAYAIQACANL/EwANAOH/AQAVAPz/AwAEAAAABgD8/+n//f8rABIA+/8TAPr/EwD1////9v/9/uP/BQAmAAMABwD+/xQA/v8AAPT/9P8MAAIABQAFAP3/HgACAAUA+v8JAPv/GgD6/xz//v/n/wkA/v///wcABQD5//r/7v////v/DAANAAkABQAIAAwABAD4/wUABACs//3//f8EAHUAAQAEAHf/BAACAAQACQCW/8f/KADm/wcAAwACABUAAAD///3/AAACABb/IAABAP7/FAD6//v/DQAGAAoA/v9h//j/qv/2//b/FAAfADoA8//U/4f///8DAA0Avf8HABH/AQADAP3/CAABAPv/DgACAP7/+v/7/5n/AwALABYABwD6/wYABgACAA8A/v/6/wkA9v/4/wYABgAEAAQAHAD8/wkABQD1/wYAAAAFAAUABgAJAA4ADwAIAAsA6//+//z/CAAHAAcA+/8CABIAyf/6/xYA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BgAKAPX/6v9s/wEA///1//v/CQAPAOz///////T/BQAIAA4A+f8DAP//9P/2/woAuf8EAAMAmQD7////AwD2/wkA+v8FAPn/CQAKAAkAEgAIAN//7f8CAP7/AAD//wYA/f8AACEAwP/1/xgA+v///xQABwD+/wkABAD0//7/BAALAO7/CQAEAPr/+f8KABAAz/8FAPj/IAACAAEACQD9/wMA8f///wEA+f/4//z//P/5/wcABAAAAA0AfP8HAPv/ZwDz//3/9v/9//z/+//x//L/9/8CAAwAAgADAP//BQAFACwA+v8IAPL/+/4BAAgAGgD8/wcA2//5/wMACgDz//7//v/5//v/9P8GABUA9/8pAPr/+v/3/wMACQD3/wEA8P/w//3/+P8FAAQA/P/5/wIA+v/v/w4A//8NAAAACgC6//j/9P/1/xMA+v/u//3//P8RAAEABQDy/woA+/8SAP7/FgD4//P/9f/3/+b/BQB1//v/9P/p/97/6P/O/wwABAD3/w4ABgD7/+3/AwAHABQAAgD3/7f//f8BAAIAif8EAO3/BAAKAKb/v/8CAPD/BwACAAgAGwD+//f///8EABcABwAVABIA+f8XAAQABADt/+f//v8OAHL/8v+d//b/AQAPABkAJgDr/8v/9v8TAAEACQAaAAAACQAFAPL/BgAFAAQA8P/o/wgA+v/+//X/BwAMAAgA/f/7/yQA//8PAAcA+P/+/xMAAAD0//P/CAC8//n/AgD0//r/3//8//j/BQD2/wIA+f8IAPz//f/0/wQA7//x//v/DQD8/wgA+f/p/wAAFQDA////DAD4/wEACAD+/wQA7P/s//v/AQD+/wIACAAKAPn//f/8/wgABgDJ/wMA+v8YAP7/+v////z/CQDu/3T/AwDz//j/wv/q//z/+/8IAAIA//+V//3/+//+//n/9//q/wAA2P/z//j/Qv8IAAsADgADAAIAAAAEAAAADAADAAsAFAApAP//6f8UAPv/AQAKAA0A8v/0/xgABQD2//n/AwD1/wEADwD6/27/DQD6//j//v8GACgA/P8IAPf/+v/2/wIAAQAHAOb/AQD8/+v/AgD9/w4A/v8FAOf/9f/n//f/5v8IAPD/6P/L/xEA9v8JAPv/CgD8/w8A+P8RAPH/6P8JABAAwAAJACgAAgD9/+v/8//e/+f/CwAAAPv/9v////r/8//s/wEAFQDm//T/9/8LAAYA/v+9/wQA0P8KAOf/zv/A/wAA9f8BAP//dv8eAEH/CwD//wYA8P/+/xwA9P/6/xcA+gD2//b/6v/9//f/ev/x/53/+P/8/w4AFwAQAPD/0//0//f///8ZABQAcv8HAAcA7/8FAAgAAADf/+b/AQAJAPz/8P8KAAwAEADo//j/9f/n/wUALwDx////CgAXAP3/7f8TALX/+//z//v/+v8JAPv/6f8CAP7////Y/wgAzf8CAPr//v/j/+z/AQABAPv/+P+m/////f8JAMD/+P8KAPj/9v8aAPb/8P8EAO7/+f///9D/9/8NAAYA+v/5/83/BwAOAMb/AgD2/yIA9f/2//T/+v8JAAAABgD+//f/+P+0//X/+f/5/wEACAD7/6X/CQABABAA4v/F/vr/CAD0/+v/9P/y/8z/BwAQAP7/FQACAAEAAwDx/wEA8f8dAPb//v/s/w4AIQD6//z/+v8CAPX/KgD9//r/8f8AAAEAAwASANv////l//j/8f8CAPj/Av/6/wEA7v8CAPL//f8BAIn/9v8EAPv/9/8LAPv/9v8CAAYAHADz/+7/8P8GAPj/8f/8//T/DQDw/wIA+P///wMAEgDn/wsA9f/g/+b/3f/s/wYAgv8EAP3/5v8GAOv/CQALAAAABQDx/5j/4//v//P//P8VAP7/9f/u//n/BQABAPr/AgAm//n/DwDh/7b/+f/7/wUAAgAIABgABgDo//z///8WAAQAGQAFAAkAGAABAPv/+//6//7/AgBs//b/p//u////AwAKAAMA/P+9/wAADAD6/xIAEgALAAQADgDy////DgD1//X/2/8CAPD//v/q/wgABAALAP7/+//9//f/FwD+/v7/9P8MAPL/9f/s/wMACQD//6P/+//z/wcAFADv/wYAAAD9/9L/DQDm//7/AgDx//v/7v/b/wgA+/8JAPL/+P///wcAtf/f/wYA5//8/wwAAQD6/wQA5f8AAAUABP/5/ykAAQD4//j/FgANAAcAuv8GAPf/JQD0//f/6f8BAEH/7f8DAPX/8f///8f/+v/t/wAABgAVAPr/v/8cAAQABAD8//v/DAB2//z/6P/9/wUAAwAHABEA+/8jAPj/Mf8iAO7/AwD6/xsACAD7//n/CAD8//P/BADw/wMA9v8rAAgA8//6//f/+/8GABAA9//0/8YA9//v/+7/9P8eAPX/EQDv//f/9v/4//3/EwDy/wEA6/8HAAUA+P8BAAUAAwD3//b/7P/r/wEA/P72/+r//f8EAPX/9f8IAAIACAAgAP//CQDr/+D/BwAWAAkABwD///v/6f/l/w4A8v8KAAoADwAVAAQA/v8MAPj/9f8KABkA4P/3//n//f8AAAIAHAAKAAAA7P/e/9f/s//9//n/8v/u//z/HgAPALMA+//n//7/AQAeAP//G/8XAAAAAAD3/wkA8//7/2v/8P+g/woA///+/9b////y/8b/+/8KAP7/EQASAGz/AQAHANf/HgANAM7/9P/I/wEA0//4//T/AwARAAkA/v8FAP3/9v8EACwA///y////BwD0/+7/RQAMAP3/9P/8/+n/AAAUAO3/pv/+/9T/3/8DAL3/CQATAAQA+f/o/wwA/f/6/woAAgD9/wEACwCt//j/BwD4/+H/BwAGAPr/AgD9//3/CADA/+P/JgADAAAA+/8KAAQAFgC+/xEA8v8kAPP//P/v//r/MwD+//7/EQDu//7/8//3//j/CgAJAA4A+v/C/x0A6/8KAPD/DQAmAAgA+//o//v/CADv////FAD9/ysA8f8PAPT/8//+//D/BQAGAPr/6f/0//7/+P8CAP7/BQD3/yoABQC2//H/+f/w//n/DgD2//7/5v/t//P/BQDs//7/AAAaAPP//v/z/wwAAgCM//n/BQD7/w0AFAD7//D/KQAJAPn/8//s//b/BwD6//v/AAD6//3////j/wUA/v8FAMj/AgAIAPn/1v/y//X/+f/0/wEAAgADAOP/EQD1/xQADAAAAAoAAwAQAOT/6v8AAAsAGAD6//n/AQD+//j/AQAsAAMADQDr/w0A3/+0////9/87AML//f8aAAYA9v/+/77/AwADAB8A//8EAB4AAAAFAP7/DAD0//7/av/v/6H/DgAEAPv/tv8DAPX/1P/5/w0A//8OABIABwABAP7/9P8p/w0AyP/9/77/AwAUAKwA9f8FAAsACAD//wUA+//1/wQA/f8CADIA//8PAPj/9f+s/wkABAADAAEA4P8IABYA9P8cAAAA/v/0/zYACAAEAAoAAAAZAOz/8//9//r/CwAGAP7/AgAKAK3//P/+//j//f8KAAIACQD///D/AQD//wQA9f8UAAwAAgD8//T/BQAQAMb/GQD3/x8A9v8AAPX//P9a//H/BAAAAPr/AAAMAPr/8P8PAGn/EwADAML/IwAEAAoA+f///ykA+v/7//X//f8IAAMAAAAVAPj/DwDv/17/AgDm/wQAEAABAAoA5P/x//P/AAD0/wQA+/8BAPr/JgAHAPf/+//s//H/AAAPAPr//f8KAP7/GwD7/+b/BwDk/wkA9f/q//f/9P/9/wQA+f8OAPX/DwAGAP7/CwB7AAQA/f/3//b/AAAFAP//AQD///r/BAD+/+r/BgAFAAkAK//+/w0A+//h/wkA+v/4////AwAEAAIA7f8LAP//DgAKAAIADAAFAA4AAAD2/wQAFAAXAPj/AQAEAPv/AwD4/xkABwAKAAgACwDS/8D////7/wkA/P/7/x4ACAAPAAAAzv/+/wAAHgAAAPf/GQD9/wIA/v8JAPr//P9o//T/n/8ZAAUA+f8EAAcA/P/M//v/FAACAAgAFQAEAAAAAgD0/xYACwC0//3//v8BABYAEwD0/wYACgAKAP//CAD5//r/AQAJAAQARQD+/wsA/P/6/yoACwABAAMAAgDy/wMAEgD5/7L/AAD+/wkA//4SAAMABQAGAB8A7P8GAP7/AwAIAAIA/v8IAAUAv//u/wgA//8eAAQAAAD+//7/+f8DAA8ACgDf/wgAGwACAP///P8DABUAv/8f//z/GAATAAMA+P8GAAUA//8AAP//+f8DAAcA/P8AAA0AAgAQAAAAw/8HAPL/CgD5/wEABwD8//r/8v/7/wsA//8CAA4A+v8KAOr/BgAHAPn/BAAAAP7/BQDB//f/9P8DAPn/BQACAP//AAAaAAUA9f/5/wAA6P/t/w8A+v/9//v///8oAAMA5/8HACsA/f8HABIA+/8GABAABgD4/07/AwAJAAwABAALAP//Jv8BAP///P/1//7///8DAAcAAAAbAAMACAD8/wMA+v8XAP//OP7+/+v/DAAAAP3/BAACAP3//P/z/wAA+P///wsABwAGAPf/DAAIAPb/AAADAJf//P/+/w4AQwADAAYAvv8IAAEACAAGAPX/y/8PAOj/BwAFAAEAHAAGAAAA9v///wQAnv8UAAYAAQAVAPv/AAAgAAcABgD6/1v/+v+j/+3/AQAiAB4AHwD7/8X/6f8KAAUACQDx/gUABgAAAPj/AgANAAkA/v/x/wsAAgD+//r/Tv8BAAYABwASAAMA+v8DAAMAGAD9//T/CAD7//r/BgAHAP7/BwAjAP//BgAKAP3/CAACAAUACAAHAAsAPQAHAAkAFADh/wUAAgAFAAgACAD9/wEAOADN/wAAFwAAAAgACQAIAAsA+v8GAP3/BAAKAAEA9P8sAP//NwABAAEACgDA/wcA/v8TAAUABgANAP//BAD//wYABQD9/wsABwD8//z/BgAIAA0ACQCR/w0A/v81//f/AgDs/////v/+//3/EAD6////CwAEAAAAAQAJAAcAFgAEABMA+/8iAAMA/v8aAAEA/P9rAAUA6//2/7D/AwD7//z//f/p/wUAFQD7/+z/AQADAPv/BQAQAP//BgABAP3//f///wYABQACAPn/BgD7//z/AQD+/w0AAQAQAIf/+v/5//P/9v/3//7/AQD7/w4AAQALAPf////8/xMA/v8g//z/8P/6////AAAGAAIA8P/5//H/6f/x/9j/CgAGAP//XgAPAAgA7f/6/xgA5P/1//r/aP8pAP//AgCq/wAA+/8IAAEAx//B//3/4f8EAAUA/f8lAAUA/v/v//z/BQABABwA4P/+/xcA///5/w0A8P8DAM7/Z//x/6D/6//1/yIAIQArAPv/1f/3/w8AAwADAMf//v8KAAMA9f8FAAMACgD6/+X/e//9//7/+f/+/wYAAgDq/5EA/f/0/wgABwAgAPX//f/8//r/+v8KANr/BAAGAN///P/D/wkA+f8IAAAAAwAGAAsACgAcAAgADAAWAOz/AAABAPn/BgAIAP//AwAiAML/+/8cAP3/AwAPAAYAAQAGAAcA+P/+/wUAAwDw/woACgAEAP//BAAEAM//BQD6/x4ABQADAAoA//8GAP7/AQADAPr/8v/8//v///8KAAcA//8VAI3/9//9/zMA+P/6/+X/+//x//f/+/+u//n/AwANAAMABQAAAAcA//9OAPn/HQD0//r+BAABABoAAwDx/9n/gQAEAAIA8v8AAP7//P8AAPj/BAAPAPf/JQABAP3/+f8GAAwA+f8CAPn/AQD9//j/AQAAAP7/+f8FAP3/6/8NAP//CgACABEA/f/6//f/9v/9//j/9f8BAPP/CwAAAAYA9v8HAPr/EAD//x8A9P/v/woA+f/6/wYA8f/0//v/6P/t/+7/wv8LAAQA/P8XAAkA///3/wQA+/8OAPH/+v8CAP///v8DAKD/EQD0/wgACwDY/8D/BgDv/wUABQABABwA9P/+//3///8MAAsAGAAAAPz/GABUAAgABQDQ/wAAAABx//X/pv/q//z/FgAdAB0A6v/M//b/BwACAAUAFgABAAIA/v/5/wMADAAHAAAA5P8KAAMAAgD5/wYADAD2/wYA8v/7//v/BQABAPb/9v8FACsA+P/4/wgAz//5/wYAFgD+/xgA9f/8/wcA+//+//7/BwADAPz//v8CAO3/4f8AAAgA8v/2//7/4/8AABMAxP/9/w8A+//8/wgABwAVAP///f/4/wEA+/8EAAIADQD5/wYA+v8PAAwAyf8EAPz/IAD//wAABAD+/wAA+P9//wQA/P8DAOD/6v/+/wsACAD+/w4Ahv/8/wMASv/2////6P8CAPv/+//4/0P//v8DAA4AAQADAAIABQAMACsACQASAPj/FwACAPH/FQD///T/DAAMAPz/+P8IAP7//f/6/wEA9/8BAAwA/P/f//7//P/5/wYADAAnAP7/AADy/wIAAAD//wIA/v/k/wQA/P/2/wUA+P8OAP//BwATAPj/+P/3/+f/+v/2/+r//P8OAPv/FAACAAcA+P8MAPv/DQD2/+L/9/8DANr/BwD9//n//f/r/8L/4//W/wgAAAD4//L/v/8CAO7/8P8VABUA6v/5/+D/BwAEAAAAwP8FAN3/DgD4/9H/wP8CAPX/EAAAAJX/FgDU//z/+/////r/AQAeAPn//P8XAO8A+f8CAOn//v8FAHX/+f+r/+7//P8BABcADwDy/7r//v/9//7/DQAQAOb/9/8UAPb/+/8IAAAA3P/U/wgA/f/3//P/CQAGAAEA+f/q//v/5v8IABEA9//9/////f/r/+X/DgDW//z//v/5////5f8EAPL/9v/6/wEA+P////D/BQAKAJwAIADp//3//P/1/wQAvv///wAABADA//P/BgD4//f/DwD1//T//v/3//3//P/H/wIABAACAPv/+v/p//z/CADJ/wgA/P8eAAEAAwD1/wYADgAJAPz/9//6/+n/1f/9//j/AQANAAkAFwCN//j/AQAOANv/8//v/wEA9v/2//3/uf/M/wIAEwD+/wgAAAANANz/8f8EAAgACAD4////9v8FACQA7P8AAPH/AQD1/yoA/v/9//f//P8CAAsAEADk//z/8f8AAO//AwD6/xr//P8QAAAAAADz//7/AQDZ/+//AgD4//j////9//j/BQADAAsA9P/2//H///8DAPf/BgD//wsA7/8OAO//+f///xEA5/8QAAAA3f8GANv//P8BANX////9/+f/FAD2/wcABgD+/+H/AgB1/+f/9v/1//T/HQD2//f/AAD//wEAAAD5/xAA2v/4/wwA1/+3//z/+v8UAAAAAAAWAPX/+P/+//n/EgADABkA/v8BABkAQQAIAPr/EQD4//3/cv/5/6T/5//7/wAAAQD9//3/rf8DANf//v8XAA0AAAAAAAMA+v8CABEA9//6/9X/BQAOAP7/8P8IAAcA8//8/wQA+v/z/xsA/v73/+3//P/4//j/6/8EAP//AQDE//r/9v8TABAA9f8NAAEA8v/5/w0A7v8DAP///f/9/93//v8EAO7////6//v/BgACALf/9/8LAOL/4/8CAP//DQAFAPz/AQAHAMn/7f8nAAkA+//6/3j/EgALAMD/DAD5/x8A7//5/+7//P/Y/+z/BQD3//T//v/f//r/9v8RAP//HgADALH/FgD2/wcA+P/K/wcAyP/8//P/+/8LAAEAAAASAPr/DwD4/+n/PQDn/wYAGAACAAYA/P/x/wAA8v/x/wAA+/8IAPf/OACGAM7/6//7//r///8PAPj/9v8HAPT/+v/0//v/GgD5/ykA5v/0//r/8P/+/xAA+/8FAPb/CQAAAPz/AAANAAYAAgD+//X/9f8BAP//+f/t//n//v/2/w0AEgD//wAAIQAAAAgA8P/h/+T////6/w4A+//8/+z/5P8nAOv/CgAIAA0AYgACAM3//f/t//r/EQAbAPn/9//5/////v8CABwADAD2/+//AADP/6///v/7/1z/8P/9/yEABwDK/wEA3v8DAAUAHgAEAET/GgADAPP/AAARAPD///9x//f/m/8DAAEA/v+v/wYA+/+z/wIADQD4/xYADQDl//3/DADu/xgADADb//7/7/8HAPj/EwD3/wcACwAAAAMAAgD///n/AQAWAP3/CAD7//7/BQD2/0QACwAFAPT//P/v/wMAEwD6/+T/+/////7/BwD5/wMAEAD8/+3/5/+RAAEA7f8iAAUAAQD9/wIArv/4/wgA/v/1/wgABQAPAAcA/v8CAAMA3P/5/ykACwD6//n/BgAAABMAwf8LAPT/JgD0/wIA7f/6/yYA9/8CAAsA9v////3/+/8BABQAEgAMAAMAuv9kAAQABgD7//v/KwD+//3/8f/6/wwA+////xMA/P8XAPX/DwDU/+3/EwAAAAUACQD9//L///////H/AgD9/wcA+P8xAPz/7//p//T/9f8CAAkA/f/5/wwA9P8IAAIA+P/9/wEADQDr//7/9v8GAAEA7f/4/wYA//8OAAkA/f/6/ywACAD6//f/7v/8/wUACwD8//v/+v/4/wAAAQAKAP7//P+G/wYABwCFANf/BgD3//3/H//9/wEAAQDk/xwA+P8QAAoA/v/X/gQADwDu//D/+v8IABoA///6/wEA+//3/wEAIwAOABEA8/8QANL/tP////v/IQDY//n/GwAJAP7/AwC6/wAABAAhAAEABQAfAAQABQD9/xYA9P/+/2//7P+g/wwAAwD9/47/CgD5/8j///8CAAMAEAASAPv/AAD8//f/N/8NANL////o/wEAEv8eAPf/BwAJAAcABgAFAPz/+/8FAAIAAQBXAPT/BAD6//j/wP8NAAEABQD8/+n//v8XAPb/FAAFAO7/AAApAA0ABgALAAMAEADp/wIAAgD5/wQABQD//wIACwCx//v/BgD+/6QADgAIAAIABADz/wIABgACAO7/IAARAAAA+f8fAAQAFQDG/xYA9P8eAMf/AADx//3/3f/z/wAA+v/3//n/DgD//+3/GQCw/xgA/f/D/yYACgAJAPv/DAAiAPv/+v/4////BgD+/wMAFwD4/w0A8P/u/xUA4/8TABoAAAALAOn/8P/6//j/8f8IAP7/BgD6/ysAEQD8//z/8f/1/wcADgD6//3/+v8AADkA/v/u/wwA8v8SAOn/6//6//D///8CAPr/CgDz/w4ADgABAAgAYQAGAAAA9f/0////BgABAAMA/v/8/wgABgD9/wkABAAEAEH/AAAMAAgA5f8KAPz/+v/9/wQACQABAPD/CAD+/xIACgAEAAUABwAQAPz/8v8GABoAGAD0//7/BgD7/wMA8v8LAAgADgAHAAIAyf/E/wMA+v86//L/+/8hAAkAAwACANH/BAACAB4AAQD3/xkA/f/+/wEADwADAPz/Zf/6/5//EAAEAPr/5/8LAPn/wf/8/xQA+/8UABkAAAAEAP//9f8PAA4AxP/+/wkAAgAUACMA+P8JAAkADQABAAoA+//5/wYACQAGAE4A+f8RAPr/+/8nAAwAAgAFAAQA9v8HABQA+//w/wAAAQASAAb/DQADAAUABgAhAOv/AgAAAAYACAAFAAAABgAFAMf/8/8CAAAA9v8LAAMACQD+//3/BQAIAAkA9v8MACQABQAEAP3/BQAWAL3/j//+/xMAIgAIAPb/BAABAAAAAQD7//7/BwAIAP//AgAMAAkAFgAGAL7/FwD5/wgA+f8CAAQA/P/5//P//f8JAP//AAAMAP3/CQDv/wIADAD3/xEADAD+/wQAwv/z//b/BQD3/wgABgD+/wEAEgAEAPn/+f8AAO7/9v8LAP//AAD9/wQAMQAEAO//BwACAPn/AgD+//v/BAAKAAIA9/9D/wQABgD8/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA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iADa/xQADAD5/x8AKADI//T/CQAaABEAEAANAAIA7v/C/+//LADK/+T/HwAKAAcA6//q//T/FAALAPz/GADo/+z/DgDz/yEA5f8cAAEA1v/4/ygA8/8dAPL/CgDn/wkACwABAAsADQANABAAFQARACIAJAAbANv/mv8aAA0AMAAmAP3/DwD3//f/9P/6/3///f8cANv/FAAFAPX/FwDp/xkA+v8nAPv/5P8MAAsAMAAOAAcAOf8ZAB4Asv8BAP7/RgARAAcA7P8aAA8A7//Q//H/5v8EABoABADx/9r/wv/w////CQD3//7/6/8GAPr/uP/j/9T/7//P/+X/AgAeAPr/EQAbABEAtv9AAPn/AAD7//H/MQAJAPP/7/8MAAIABgCj/xQABgDo//P/uP8RACMA+P8JAPj/9P8AANz/sv/u/xEABwACAPj/9/8bABIA9P8NABQA8f/3/wkAEAACAO3/FAAAABcAEgDO/w0ACQAiABAAAAA2AAUABgDs//P/IwDS//P/wP/8/5v/EgD3/+3/GQAAABgA+/9D/yEA/f/V/z4AGwAOABMA+v8IALP/DwAUAPf/3/9lACcA7//9/yMAHgATAA0A7f8jAAIAwv8VAP//DgD+/xkAJQAJAN7//v8CABMA9v8rAPb/AADU/wwA+P/y/xoAGAD3/+T/EACIAOH/DQAPAPr/IwAAAMv/AAAJABUADwAVAAsA///r/8f/8P8sAMr/+f8lAAMA///v/wAA/P8gAA4A/f8XAOf/+v8DAPD/DwCb/xkAGgDT//r/KQD4/xAA8v8OAOL/FgARAPv/DQADAAwACwASABUAJAAsABgA1v+O/xUA2v8yACQAAQDp//n/AgDy/wAAiv/y/yAA3v8OAAEA9f8fAO//FQD9//3/BADm/xUACAASAAYABwA6/xcAIwCz//P//v9EABoADQD1/woADgD8/8T/8f/j//7/HgACAO3/FgDD/+D/CgAIABMACgDo/wIA/P/B/+b/AQD2/9T/5f8DABsA+v8IABoADwC7/zoA7v/y/wIA6v8tAAcABgD7/xIABAAJAKf/EwDv/+z/8v+4/xQAIgD//woA7//x//v/+f/C/wAAEgALAOX//f8UABoAEQDu/+3/FwDp//7/DAAOAAIA8P8WAAsADQARANb/CQAIACAABgADADIACAAWAO3///8kANP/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5v8gAAsAGAAXABMA9//9/6X/8v8wAMv/5v8iABIACgDu//T/4f/5/xYAEQAbAA0A+v8NAOr/FQAPAAMABgDy/wAAJQD7//v//P8RAOP/CgAaABIADAACABMAFQAOAA4AEwAYABgA0P+b/xgAAAA2ABwA+v/y//X/7v/u//j/Yv8AACEA7P8NAAQA5/8BAOH/HAABAAwA5f/k/wMABAATABUADAA6/yQACQCv/wkA+P/v/xUACwDl/woA/v/0/9P/8v/h/wUAHQAQAPT/LADA/wUA/f/s/+3/CADy/wEA8f+8/+z//v/p/9r/6v8YAB4A+/8QABwADQC+/z0A8/8OAP//AgA+AAIA5//z/wQACgAaAK3/FQDj//L//f+5/xcAIQD5/xcA8/8xAP//CACa/+T/GQAmANz/+/8NAB0ADADw//b/FgD2//L/EQAMAPP/5/8QAAUAUgATALf/8v8OABgAFQAAAC0AEwARAPj/AgAkANz/9v++/wEAmv8aAPf/+v8aABAAMQDy/z//GQACANb/PgAcABgACQD6/w4Aqv8OABYA+f/k/x8AGgDs//n/HgAkACYADwD1/xsABQC//xQADQASAAAABwAiAPX/7f8JAOv/EQD8/ygA7v8LANP//v///+3/GwAVAAYA5f8UAIcA4v8XABgAAAAiABkAyf/9/x8ADQAdAAsAEQD4//z/p//v/zAAy//l/x0ACQAGAO3/9f/r/+T/FAACABQA5//2/wcA8f8SAPP/EQAAAO//DQAmAPb/AwD0/wUA4P8OAAYABQANABEACQASABEACwASABoAFwDQ/5P/GgAIADQAIADy/w0A9v/n/+//+P+A//j/IADk/xMABQDr/xAA6f8cAP7/BQD5/+X/CwAIAAwAAAAPAD//IAALALT/CAD9/+//DQANANT/EwD7//j/2v/y/xYACQAZAA8A9P/i/8D/9v///wgA8v8JAO7/BwDt/7r/7f/O/+b/z//n/xsAIQAAABAAIgAWAL7/QQD5//b//P8BADwA///V/+z/DQAIAAMAsP8UAPL/9v/3/7X/FgAhAOv/FQDw/zQAAgD4/53/4f8ZABcA///9/+P/GwANAPf/DgAVAPn/AQAWABIA9v/r/xQA/v9OABkAwv8TABAAIwAXAAYAMAASAA8A+v/4/yYA2f/x/8D/AwCY/wsA7//t/xQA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GwDo//f/wP/O/+7/AgAQABEA1v84/zsAEgBf//f/xf8GAB8AAwDU/xwAHQD9/7j/zv/+/wcAKQA2ANv/EACB/wIACwD5/wcACwALABgAMACf/wsA8P8TALT/wv8TAD4ACQAAAA8AQACf/xcABgDQ//7/CABNAPb/5/+3/w4AJwAgAP7/HACF//v/JQCa/ycANAACAA4A8/8VAAQAFwDJ/8b/FQArAMz/+/8JAB0AEwDr/xIACwD9/zcABQAKAN7/6P8eAPb/KAA3ANH/AQD8//b/FAAlADv/HAARAN3/0f8gAKz//P+l/wIAQP8MAA4ABAAcAA4AIwAEAC0APQAUAL7/AAAVABsAMwDi/wIAlP/9/yYA1f8NADQAKgDz/6D/LABAACAAFgDm/xIATQDF/+n/TAAYAAIAFQA/APb/9//t/+D/GAAQACIACgATAMD/FADj/9//PAAfAA4AJwAtANr//P8IAPH/4P8ZABkAwP/n/yAA+P8hAAUADgD7//j/0//z/1gAiv8LAMj/AwAOAO3/+f/w/wz/KgAQACkABwD8////y/8hACsAGgAdAPv/LgAVANj/7P8NACIAEQAUAPj/HwAZAAYADwADAPb/GwA3ABoAGwA1AKD/LwAJAGUA+/8HAP//6v8l/yEA6P/u/hEALQDP/wsALQABANb/+f8fAPH/CADH/7///////w4A+f/l/zj/NwAPAG7/8f/N/28ALQAKALz/FgAaAPn/t//L/wEACQAvADAA5/8aAIP/BQAKAPz//P8CAPv/GgAhALD/HgDp//b/tf/A/xgANgAOAAIADgAoAJz/JwAIAL//9/8OAE0A9P/w/6v/EwAJAFIAAQAaAMP/9v8kAJH/JQA1AAAAHwD4/yIABQAsANL/0/8RACIAuf///wcAHAATAOP//P8MAPr/JgAPABUA4P/s/x8A//8oADMA3v/0/wEAFQALABEAXP8WABEA6//O/yUAq/8FAKb/CAA+/ykA/v///yAADgArAAIAKQA6AAEAwf///xUAGQAmAOb/AQCW/wsAIwDR////MAAXAAMApP8gADwAKQAcAPL/GQBbAMH///9CAAwAAAAnAEQA+//x/w8A8f8aAAgAJgAGABsAuv8XAPf/7P80ACIADwAqADMA1f8CAAcA+//e/yAAAgC0/wMAHQD1/yIADAATAAYA9//P/+b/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IQDv//b/HgABAAgAGAD+//P//f8RAAkAKgC0/yMAEwDx/9b/+f+v/wkAsf/5/0P/MQAVAP7/GwDy/xYAFAAuACcACAC6//b/CwAaAAsA4/8JAKj/GwAlAOT/DAADABcA+f+n/x8ATwAxAAIABwABAEwAxv8HAB8ADwAHACsASwATAOn/DAAAAJoADwAtABEADAC9/wUA8v/s/ygAJQALADIAEgDb/xoA+f///+T/NgABALr/AgAdAPr/EQAFAAYAAADD//3/+/85AI//CQDA/xUADQDr//v/+P8cADIABQAXAAUAAQDX/+T/GwAoAAUANADd/zkAGADE//r/DQAJABoABgABAPn/FgD//xgAAQD+/xoAMAAjABoANwCc/x4AFQBYAAIAJwAbAO7/BgAbABsAlP8iACcA2f8LACIA9v8kAPH/JQDj//r/3f/n//j//f8DAAUA0/82/zoA8/9j//f/s////yEA+//e/xMAGgAKANH/y/8AAAgAMgAsAM7/CACH/xEACgADABMACQD0/xkAZwCw/yIA6v/h/8T/wP8bADkAFQDr//r/KACo/wgABgDu/xIAAABVAPH/6/+9//3/HgAjABQAFgDs/woACQBY/x4ANwABAA0A//8BAAEAEwDD/9D/DgAiANj/CQD1/yAAEwD2/xQAAgAKABUAHwAoAPj/9v8XAAcACAAeAAsA/f/c/xQAGQBMANz/LgARAOn/3//v/67/DwCz//b/Rv8aAEIA/v8SAA4AGAD3/ywAOAACAML/+P8dAA8ADgDL/wcAmv8JAC0A6P8sABMAHADw/6b/HwBQABAADwAGAFgARgDG/w0ACQAPAAoAEABWABIA8P8FABYAFwAIADIACgANAL3/GACZ//L/MgAhAAQALgAHANn/LwD9/wUA4/83ABIAwP/4/yAA+f8gAAUAQQAGAOX/FAACADcAiv8eAMD/FAAHAPr/BwD1/xcAKQACAB4A8//9/9P/2f8eACYADQAaAOX/MQARANX/BgAsABIAIgAXAPz/CgAaAAEAPQANAAIAIQAqABYAFwAzAKT/JgAJAFkAHAAEAP//5v8aABsAGQCW/x0AIwDL/xAALwD6/wcAAAArAMr/DQDc/+3//P/8/wMAAQD//zP/NQD//2j/+//R/xEAIQD+/9f/DQAiAAMAwP/L/w8ADQA5ACEAzv/y/33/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CQAHAAwAEQAZAA8A5P8nAPX/nf/w/wwA+//7/xAA/f8EAA4AKgAEAA8ACgALABIA8P8OAAQADgAAAOn/CQDw/wQA8P/m/4b/9f/Z/wUA+v/t/xgAFwAKAAsA9v8QAPL/DgD3/9r/3v/+//v/BAAQAPj/9f8KAOv/+//0//H//f/6/wEAEwDz/+r/+//3/6T/9f8LAPn/4v/3/wQA+P8YAAAACgDw//D/A//5/xUACwD9/7v/EAADAOr/BQADAPT/EwDf//v/+v8AAAMA9v8RABAACwAPAA0AdP/7//b/5v/s/w8A+f8DAPn/9v/u////+P8HAAYA9f/z//v//P8WAO3/u//k/+//EgD//wAAIgD4/xcAwv/L//r/HwD8/wEA/f/6//b/BQDf//3/GwAiABQAy//7/yQABADj/wIABgD5/wEAv//6////7f/x/woACADv/5b/9P8MADsA3f8GAAcA9//q/+H/3f8QAAoABQAUAA0A5f8VABcA///9/wcAAwDr////fv/p/9T/FgDn//n/+v8KAOz////k////Qv/o/+v/SQDs//H/9v8KAPv/IAD6/xcAAQDz/wMA/f8CAAsA6f8EABcA0/8EAAYA+f/0///////+/wMAwf8NAP//MQAPABwA8v/3/w8Ahf8WAAcA+v8CAAcAAgDr/w4A7/8PAPf/CQASACcACgDj/8r/DAB0/wYADADt//j/GwD7//v/AwApAAEABQD9/wsAFQDz/wYA+f/4/wIA+v8KAPr/7v/7/+X/dP8OANH/+f8XAOn/FwAkAPv/9v8RAAUA8v8LACAAwf/n//v/9f8FABcABgD2/xQA+v8CAPn/8v8EAPj//f8ZAGT/+v8BAOz/if8AAAoA2/+//yIA+//6/w0A/f8UAPX/8/8h//n/GQALAPb/aP///xMAGQANAPr/BwATANj/AQAFAPX/AwD7/xMAHQANAAkADABY////+//X/9H/DgD5/wUA8P/7/+z/DQD4/wEAAwD3/w0A9//n/w4A9f9N/+D/+v8OAPf/AQAOAPT/GgDY/77/+v8dAO//AAANAPL/9v8JAO3/AgAZACMAEwDK//7/NAD+/+H/5f8CAPf//f/H//n/+//m//b/MwD2/+n/v/8DAAUALwDg/w0ADQDt/9r/4v///x4ACAD+//L/DADM/wkACQD8/wMADQD+/+j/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6P8IAPz/5P/2//v/6v8CAMf/CwALAH//DADn/w8A/P8HABIA6//e//7/6//9/wMA+//y/w0ACAD4//3/DQAAAAQA9/8AAPP/7f///wkA+//8//D//f8DAAAAAwD4//7/IgALAAsAFwDx//L/EwD9/wMAxP/3/+D/CgAKAPP/JAD1/xEAAAAHAMb/AQAJAAUADADt/wAADQD4/xD/9//r////+v/m/wwA9////+j/CADx/xsACADy/1L/7P8aAPL//f8AANn/AgDz/wkA7v/S/wwA/v///wIA4//2//v/+/8CAPv//f8QAAsAif/4/w0AAQDj//n/+f8AAO//9f8XAPz/sf8PAAcA1//z//b/7P/n/wAAAQD0//z/CwD0/wgA/v8BAAoAEf/5/wIA7/8JAAAA8v/5/x4Azf/4//3/KwDv//n/AgAIALf/+P8NAAgAcP/2/9v////+/9D/+P8CABAA+//Y/v7/9/8RAAsA6f/9//r/CgD+/y//3v/4/w4A+P/x/wcACQDu//H/3f8HAP//DQD6//f/AADa//7/AAAKAAgAAgD1//j/Y/8VAAQABwDx/wUADQD4/wEA+//8//T/9//1/wIAHwAUAPr/CADx/w8ABAD2/+j/9P8BAAcA+v8CAPX//v8KAPv/BQAIAPr//P/1/9r/9/8WABIA+v/p/wMA8P/v//r///8LAAkA7f8KAAsAkP8BAIv/BgADAPr/CAD7/97//v/y//j/BgD4/wEAEAD7//z/GQDi/wMA+v/5/xIA+f/v/wAAFgD9//T/9v8FAAUA//////3///8XAAgA+f8QAPH/9/8TAPr/CADE//z/7f/u//b/9/8tAPT/AgADAPf/8f8CAAUACgAPAO7/BwAGAPH/Zf8AAOv/9P/5//X/BAALAAIA7P///+//GQAQAOr/kP/5/xgA+v/x/wIA5v////j/+P/z/+H/CwD7/wIAAADc//3/9/8AAAwA/v+NAAsAAADI//H/AAAJAB4A/P8CAAcA8v/p/xAA/P+6/xIA9v/0/+7/BQDw/+n/6P/4/xMABAAOAPz/AgAAAP3/DgCA/wAAEQD1/wYABQD1/w4AKQD///z//v8kAPD//v8DABYA0//V/+T+DQD9//b/BQD9//T/7//4//v/EAD6/1n/BQD0/w4ABwD0//v//P8QAM//tv8PAP///v/7/+j/CgD//+H/BgAFAA4ABAAKAAEAAgD5/+j///8BAAkABwAIAPn//P9N/wYA/f8eAPj/DgAOAPn/AAD3//3/AQD+//v/AAD5/wQA/P8IAPr/DAD3//b/6f/v/wQA/v/2/woA+v8BAAIADgAIAAcA8v/f//b/+P/6/w4A9/8BAOz/CQAAAPb/+f8DAAcACAABAAsADQDy/wQAqf4HAAgA+/8CAAwA5//9/+n/9v8KAPj/EAAOAPH/AAAFAIv/BAD5//n/GQD2//j/AAADAAcA8v/z//v/BAAEAPn//P/6/xgABwD2/8//+f/v/xIA+f8JAMj/9v/+/7j/4f/9/y4A/f8IAAMACgD+//v/AAAKAAMA/f8NAPj///+y/////f/7//r/9P8GAAwA+v/8//T/+P8aAA0A3/+Y/wMAEQD9//X/BQDy//3/IQD0/+n/BQAHAAEA+/8KAOT/AgD9////AQAJAAEA7//9/9v/9f/4/wwA9P/7/wYABADz/+z/CQD3/8//DwDp/+b/8P8GAO7/7v/C////HwAHAAkA9P/N//z/AwAOAL7/+/8XAOD///8LAPj/EAAUAP///v/6/w0A7v/7/wYAEgDd/7b/3/8QAPb/8v8GAP7/4/8LAP3//P8QAPj/zv8AAP7/CgAJAP//+v/4/+j/sP/w/w4A/P/5//j/8/8FAAYA9f8IABUACAAKABEAiADf//f/7/8AAAUACgACAAAAAwD2/zn/BQD0/wsA+f/4/w8AAAAEAP7/BADs//3//f8GANv/DAD+/w0AAgAHAPX/9//t/+7/BQD4//f////1//v/DQAcAAkABADr/6j/+f8DAOn/AQATAP///P8EAPf//v/3/wEAy/8JABEACAAPADgAAQB4/wgACADx/wQAGQD0//3/8//6/wUA9v8SABEA9f8QAB4AAv8CAPX/+v/t//z//f8AAAEA/f/0/+f/AQAGAAcA+P/M//r/AgAFAPn/CP/3//T/EgD7/wYA4P/4/wcARP/W/wYAKgADAAwABAAXAPz/AwD3/wwA/f8RAA4A7v/9/+v/AQD6////9//5/wMAAAD8////8/8BABYAAgDh/6H/BgD+/wcA+v8KAPj/+//5/+r/6P8QAAQAAQAwAAEA7P8HAAYADAD5/wkA/P/M/wAAEgDw//j////r//3/AwAEAPD/9/8CAP7/3/8SAPP/8P/y/wgA8//z/+b/9/8nAAsABwDw/wEA9f///w8A6v/9/xIA0/8DAAoA7//9//n/AAD+/wAA/f/6////AgAKAPD/uv/q/xIACwD+/wEABQD0/ygA8v/7/xQA+P/0//3//P8JAAkAAAD+//f//P98/xkA8P/8//b//f/7//3////6/wEAFwALAAoAEgADAAoA9P/2//7///8FAAEA9P8DAO7/M/8BAO7/BAD6/xoAAgACAAYAAwAEAAIA/f8AAPz/0/8NAP7/DAALAA4A9f/0//z/+f/8//P/+v/6//r/7/8TABMABgAGAOr/Q//+/wQAmADj/+z/+//8/wUA9v8DAPz///9h/wAAFAAHAAgAIQD+/93/BQAIAPL/BgATAPT//f/R//P/AwD3/xMAHAAHAAIA/f+n/gAA9f/5/+D/EAD6//n/AgAAAPb/5v/9/wYAAgD5//v/+v8AABIA+v8e//n/8v8OAPn/BwDx//j/DABP/87/BwAmAAMABAAMABgA9v/9/+z/DAD7/yAAEADq//7/9f8AACz+AwD8//f/AwDz/wAA+//x/wIAEgADAN7/lP8JAAgADwABAAgA+v/4//L/6f/n/xAABQAEAAkAAgAbAAoAEAAGAP//EADz/8L/EAD4/+7/7f8WAPD/AgAAAAQA7f////j/BAATABMA9P/j//H/AAD5//f/AQD7/w8ADgD+/+f/AAD6/wcAFQDy//3/CwDD/w4ACwD1/xYA9P////r//v/t//3///8FAAoALwDj/+n/EwD0/wIAAgAGAP//IQD6//j/GQD4/wgAAgAQAAoADgABAAMA/f8IAHL/LwBz/+//9//+/xAA9v8BAAEAAQALAA0ACAAVAP//CwABAPb/AAADAAcABwDt//b/9P9o////6v/9/wEAGQAEAAQABAABAAUA7/8AAAAA/P/U/w4A/v8FABUABQD+//r/BAD///n/6P/1//j/+P/v/xsAEwAKAAUA6/+B/gAABADB/7T/BwABAP3/+v/t/wkAAgAAAFD/+v8YAAUACgABAP3/AAAEAAkA7f8WAA0A+//7/97/9v/+//n/EgALAAoA///7/+n+AQDz//3/2/8FAPr/+P8EAPj/9//3//3/AwD7//r//f/7//n/DgAAACT/+f/0/w8ABwABAPv/+P8LAIP/zP8LACAAAwAFAAUAFQDz//b/7/8JAAAABwAQAOH/AgAFAPz/EQD3//7/9v8BAPH/AAD8//L/CQAZAAAA3v+H/wkA//8JAP3/BAD9//z/9//m/+7/FgACAAIALwABAPP/BAAdAAMAAQAZAPT/tP8MAM//8f/g/wEA9P8CAAcABgDt/wEA7/8DAPv/EQD6//T/9P8DAPz////3//n//v8LAP7/7P8BAPj/BQAXACEA+//8//3/EAAKAPn/CwD0//j/+P8CAOT/AAADAAsA/P/4/yMA2P8PAOv/BAD//wwA9v8YAPX//f8eAPn/DwACABEACQARAPj/AgAKAAEAe/8wAM//7v/0//z/BwDz//v/AQADAAoACgAIABoA9/8LAP//+/8BAAEABgAJAOb/9f/0/0j/+//s//r/+v8oAAQABwAFAPn/BwD8/wEAof8FAM7/EAD6/wUA7f/p/x0A///g//L/BQADAPr/7//5/9P/GQD+/wYADwD2/xIAAQAr//n/FwDz/+3/9f8BAAQA7v8BAOv/xf8MAK7/CAACAH//7P8VAPP/9P/q/xcAt//r/wAAfQDF//z/9v/b/w0AFAD3//f/CQAAAAMABQDy/+3/8P/r/w4A/f/8//f////b//H/+P/o/wAA9/8BAPT/zP/m/+n/CQAHAPf/kv/3/+3/IAD//wYAGgDj/xYA8/8JAI/+6/8LABIA///6/wgAFgD6/03/CwDt//f///8uAAMA8P///wkA7P/2/xkACQDt/zr///8XAOv/BwD//+7/+v/2/wMA9/+1/wwA9//8/wAA0//e/////v8eAPv/7f8FAAQAk//v/yEAAQD2/wAA/f8ZAO7///8OAAYAqv8OAPz/5f/r//7/8f/m/+z/5//Y//n////4/+b/+v/r/wIAXf/8/+L/2f8ZAPX/7v/j/woAAgDs//7/FQD6//n/AADe/6f/OgBWABIAwP/6//L/AQAAANz/8P/9/x8A/P/d/wIADAAQAAUA5f8JAOr/+v8vAKL/eP/6/wsA9v/0//3/BQD4/9j/lP/x//H/5f/t/+P/AQDr//7//P8GAAIAAADz//P/Vv8LAP//DgDV/ygA9P/6/wMA6v/+//7/+v/n/wMAAgANAP7/AQDr//H/CgD///D/+f/8/wYAAgDm//r/x/8cAPX/IwAHAPf/FgAGAEP++v8YANf/+//v//n/9//w////8P/M/wIAzf8JAAAAdf8KAAoAAAD4//b/CQC8//r/BQAhANn////6/+3/EwAVAPf/AgARAAIAAgAEAP3/7v/x//L/DwD2//n/+//9//L/+v8BAPf//f/8/xYA5v8GAOP/6P8OAAMABQDO//r/4/8dAAUABQAlAOn/GQD+/wcAZ//z/w0ADwAOAP7/AgAUAP3/Lf/P/+//AwABAPj/BAD8/wEAGADw//z/EgAIABMAYf8LAB4A8/8JAPn/9P8AAPr/EgD0/8v/DwD///f/BwDj//b/AQAFABQAAADq/wYAEgCY//P/GQAEAO3/BwD3////7v/8/xcABgCf/xQADgDT//H//f/y/+r/8v/0/+j/9/8KAEMA/P/8//7/CwAL//v/6P/d/xQA+v/2//D/CwACAPT//v8gAPX/BQAIAPL/qf8oAHn/CwC2/wMA8P8QAAUApf/5/wEAHQD//5T/BgAPABAACwDo/wUA8v/6/ykAKf9v/wUAHgD5//j/BAD///v/6v+Q/////f/3//r//v8KAOz//v/1/wUADwAKAPj//P9O//n/AQAOAOL/IwDq////AQDp//n//v8IAPH/CAALAAsA/f8BAO3//f8LAPn/7f/8/wgAAAD7/+7/+P/d/xYA9v8VAAYAAwANAAEAUv4AABgABwD9//r/+v/9/+v/AgD7//H/CwDf/wgA//9u/wUA8P/3//7/+f8EAOT/8P8CABgA3v8EAPv/8/8QABAA+v/+/wsABQD///z/AwD3/+3//f/9//7/9//+//v////3//z/9//8/wgAAgDt/xkA6//r/xEAAgANANT/BgDf/w8AAAD+/ykA7f8SAP7/BwD///D/EwAQAA0A+P8EAA4A+//2/uD/5f/8/wAAw/8IAAQAAgD7/+//9f8VAAoAhACF/wYAFwD1/wIA9v/w//7/+v8CAPT/y/8NAP/////+/+D/9//4////AwAHAPn/+/8LALT/7P8aAAQA7f/+//r//f/1//f/FgAEAK//CQADAM7/6/8GAPL/6f/y//T/9P8AAAgAFQAKAPj/+P8MAB//+//6/+z/DAABAPD/CgAOAMb/9P/8/x8A+P8CAAYA/v+m/wYANP8KAK7//f8CAAsA/v+a//r/AgARAAAA2P4EAAMADwAKAOj/AAAAAP7/EQCf/8f/AwAIAPn/+f8DAP7/6v/+/9H/BgD//wsA9f/+/wQA7//8//D/BAAKABEA8P8BAFP//P/9/wgA7P8PAPL//v8CAO7/+f8AAPb/8/8EAAkADwD5/wEA9P8AAAEA+v/g//b/BwACAPz//P/6//L/EAADAAMADAADAAAA9//l/wIAGQDs//n/8/8CAPz/8P/8/wMAEwAJAPT/CwAMAHP/BwCg/wMAAgD7/wQA9//s/wEA5f/r/woA9//6/wgABAD5////1P8IAAAA+/8JAPv/BwD9/wAA+v/0/+//AQAKAPv/AQD5//n/CQALAPj/DAD0//L/EAD//wsAxP/7/+f/8//o//f/LwDx/wYAAQD+/wUABAAIAAYAEQDs/wwABAD3/wf/9v/z//3///8AAAcAHwD//wAA/P/6/xYACgDk/43/DAARAPr//v/5//D//P/3/wYA9P/t/w8AAgAFAP3/4//+//X/CgAOAPn/BQD2/woA0//s/w0ABwAZAPr///8BAPf//P8VAP//uv8QAIAA4P/y/wYA6P/n//T/AAATAAIABwAAAAwA+v///w4AZv8AAAwA8/8FAAgA8/8DACEA+v/5//3/HgD2/wMABQAlAOD/4v+K/w0Ax//7/wgABwD6/8D//f///wwAAwCE/wQA7P8KAAYA6//7//z/BQDG/73//f/6//f/+P/w/wIA+f/w/wQABQAJAAoACQD2/wgA+//o/////v8MAA8AAgD5//7/rf8BAPr/EwD6//7/AwD5////9/8GAPn/+//z/wcA///+//z/BwD6/wkAAQD5/+//9P8EAPf//v/+//r/9v8QAAUADgAHAAAA8f/6/wQA9f8QAA4A///8//z/+//4/wAAAgAyABAACgAHAAwAi/8CAGf+AgAJAPT/EgACAPb/BgDv//D/CAD4/wIAEAABAAQA+/9y/wsA+//9/x0A///4//r/AQD8//H/6f/9//7/+P/5//n/+P8EAAMA9f/Y/vj/8P8OAP//CwC7//n/8P/A/9r/AgAyAP////8BABEABwD8/wEACgACAPT/EwD9/wIApv/3/wEAAQD+//j/AwATAAAAAgD0////FAADAOH//P8MAA4A///4//n/9f/9/xoA+f/z/wQAAgAHAAAABADi/wEA/f8FAAAABwD0/+n/BwD1//H/+P8TAPT//P8CAAsA/P/1/w8AAwDO/wwA5v/u/+3/CQDn/+z/5v/4/wgAAwAMAO//FAD5//f/EADt//n/FQDx/wYADAD2/wMACgD1//n/AwANAPr/BwAFAB8A7f/L/yQADgDp//z///8HAPT/0f8BAPr/CwD+/9z/AgD7/wcACQDt//j////4/9///v/9//r/+f/6//3/AgAAAPP/AQAJAA4ACgAHAPn/CgD2////AQD8/wUADAAEAPT/AQDg/wAA+/8BAAEADQD//wMACAD4/wMA9f/4//X/AQDj/wsA/P8JAAIACQDs//j/7//3/wEA/f/5//z/+f/8/w0ADAD//wYA9P+h//n/CQDx/wAA8v/7//T/8P/5/wEA/f8EAKH/DQASAAcACwAfAAYAmf8JAAgA8v/y/xEA8f///+L/7P8KAPv/EAAKAAMACgACABX/BwDy/wAAEgD2//n/+v8BAP//9f/l//z/AwD6//v/9P/3/wEACQDz/8P+9v/u/w4A/f8HANT/9v8CAGz/1v8DADAA/v/z//7//P8JAP3//f8GAP//DgANAPH////a//f//v/+//z/+f8HABQA+v/+//X//v8VAAEA3/8l/w0ACgD1/wAA/v/2//b/+//1/+v/BgAGAAIABgACAOL/AgACAAUA+v8HAPL/4f8NAAcA7f8AABQA7//+/wIACgD2/wAACAABANf/EADy/+b/8v8DAO3/7//p//z/DwALAAYA9P8UAPv/BQAQABEAAwAQAOP/CQANAPP/BAAMAPj/+f8AAAIA+f8AAAUAHgD6/8//5P8VAPz/+f8BAAYA9f8LAPz//f8VAPz/+f8AAAEACAAEAPj/+f8KAAAAjv8YAOz/9f/y//T/AAD8//n/AAAAAAoADAAKABIA+v8JAPb/9/8DAAIACQAIAPP/8//5/x0AAQDx/wEA9/8YAAAA/f8FAAIAAwDz//3/+/8AANj/DgABAAoA+/8IAPn//v8AAP7/AADr//v/8v/7//T/GQAKAAsAAwDx/6b+AQAJAMj/pv8HAAAA+v/Z//L/BwACAAAA1/4EAB0ABQAJACAA9//p/wMACQDs/xgADgD9/wEA5f/z/wMA9v8LABAADAD9//7/2v4FAPH/BAAMAAkA/f/1/wYA///4//z/+/8CAPf//P/+//n/+v8HAPv/Cv/4//b/DAAEAAMA/f/4/wAAWP/T/w0ALQAEABEACAAgAAQA8//u/xEA+f8SAAsA6v8EAPP//P8GAPD////6//////8BAPn/9f8FABQAAwDX/wH/CAAIAAAABQABAPr//v/8/+b/8P8RAAEABAAFAAQA9/8KAAgADQD7/xUA8//G/wYAFwDv//3/DwD3/wIACQAJAPP//f/+/wkACAAWAPf/6//1/wEA9v/1//n/9f/6/xAAAwDp//b/9P8CABYA+/8BAP3/CQAOAAkA9v8GAPz/+v/z/wEA9//5/wUABwACACgA7v/a/xAAAQD+/wAACwDx/xcA+f/+/xoA/P8IAAMADQAKAAwA+P8BAAEA+/9v/zgA1v/1//b/+f8JAPX/+//5/wAABQAPAAsAFQDw/wsAAwD7/wcACgAHAA0A6//z//b/PAABAOv/AAAAABsA//8AAAYA9v8KAPv/AwDu/wEA1f8TAAIAAQD2/wgA8v/+/wEAAAD5/+r/+f/u//7/9f8WAA8ABwAGAPP/nf4CAAcArv/Q/9z//f/6//b/6P8LAAMA+f8s//T/HAAGAAIA///0/wIAAgAGAPD/CAAGAPj/AwDW//L/BAD+/wwAEAANAAQABAD7/gcA7/8DABgACAD6//L/AwD4//v/CQD6////+P/7//j/+v/5/xMA+/8T//T/9v8OAAkAAQD9//r/CACX/9T/DAAiAAMAAAACAAoA///0//D/DwAGAAwAEADm////+v/0/xAA8P/7//b//P/4//z/9f/1/wQAEgABAN3/T/8KAAAA/P8IAPz/+P8AAPr/5v/w/xQABwAGAAUABAASAP7/DQABAPz/EgDx/8L/GgDG//D/9f8OAPj/AgACAAUA9P8DAPP/CAASABcA9v/x//X////7//n//v/x//j/EAD8/+n/AAD3/wIAFgAmAAEA7P99AA8ACwD2//v//f/z//X////s/wMA//8MAAYA7v8jANn/FQDt/wAA//8NAPT/EgD2/wAAHwD8/xEABgALAAkACQD2/wIA+//2/23/MACd/+//9f/7/woA+f/+//j//f/+/wkACAAbAPT/CwABAPv/AgABAAEADQDu//j/9v/e/gEA5v/8//7/JwD9/wUAAAD4/wYA8v8CAOP/CADW/xMA4P8QAMf/OADk/9f/6v/W//v/1//n/+P/yP/1/1sAKwA5AAkAuP/d/+r/1f/6/00AHQAFANj/FADZ/wwA5v/U/9//JwA6AM8AGwDO//3/1/8HAAUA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';
}

//}}}
//{{{  wasm
//
// The net kernels (net.c built with clang), base64.
//

function getNetWasm() {
  return 'AGFzbQEAAAABIARgBX9/f39/AGAEf39/fwBgBn9/f39/fwBgA39/fwF/AwYFAAEAAgMEBQFwAQEBBQMBAAIGCAF/AUGgiAQLBzwGBm1lbW9yeQIABGluaXQAAAZhZGRzdWIAAQlhZGRzdWJzdWIAAgxhZGRhZGRzdWJzdWIAAwRldmFsAAQKggwFOQBBACABNgKEiICAAEEAIAA2AoCIgIAAQQAgAjYCiIiAgABBACADNgKMiICAAEEAIAQ2ApCIgIAAC6UDAQt/QQAhBAJAQQAoApCIgIAAIgVBAUgNAEEAKAKAiICAACIGIANBAXRqIQcgBiACQQF0aiEIQQAoAoiIgIAAIgYgAUEBdGohCSAGIABBAXRqIQogBUF/aiELAkAgBUEJSQ0AIAtBA3ZBAWpB/v///wNxIgBBA3QhBEEAIQEDQCAKIAFqIgYgCCABaiIM/QAAACAJIAFqIg39AAAA/Y4BIAcgAWoiDv0AAAD9kQH9CwAAIAZBEGogDEEQav0AAAAgDUEQav0AAAD9jgEgDkEQav0AAAD9kQH9CwAAIAFBIGohASAAQX5qIgANAAsLAkAgC0EIcQ0AIAogBEEBdCIBaiAIIAFq/QAAACAJIAFq/QAAAP2OASAHIAFq/QAAAP2RAf0LAAALQQAhDUEAKAKEiICAACIAIANBAXRqIQEgACACQQF0aiEAIAkgBUEBdCIMaiEGIAogDGohDANAIAwgAP0AAAAgBv0AAAD9jgEgAf0AAAD9kQH9CwAAIAZBEGohBiAAQRBqIQAgAUEQaiEBIAxBEGohDCANQQhqIg0gBUgNAAsLC9MCAQd/QQAhBQJAQQAoApCIgIAAIgZBAUgNAEEAKAKAiICAACIHIARBAXRqIQggByADQQF0aiEJIAcgAkEBdGohB0EAKAKIiICAACIKIAFBAXRqIgshASAKIABBAXRqIgohAANAIAAgB/0AAAAgAf0AAAD9jgEgCf0AAAAgCP0AAAD9jgH9kQH9CwAAIAFBEGohASAHQRBqIQcgCUEQaiEJIAhBEGohCCAAQRBqIQAgBUEIaiIFIAZIDQALQQAhBUEAKAKEiICAACIHIARBAXRqIQggByADQQF0aiEJIAcgAkEBdGohByALIAZBAXQiAGohASAKIABqIQADQCAAIAf9AAAAIAH9AAAA/Y4BIAn9AAAAIAj9AAAA/Y4B/ZEB/QsAACABQRBqIQEgB0EQaiEHIAlBEGohCSAIQRBqIQggAEEQaiEAIAVBCGoiBSAGSA0ACwsLmAMBCX8gBUEBdCEGIARBAXQhByADQQF0IQggAkEBdCEJQQAoAoiIgIAAIgUgAUEBdGohCiAFIABBAXRqIQsCQEEAKAKQiICAACIMQQFIIg0NAEEAKAKAiICAACICIAZqIQUgAiAHaiEEIAIgCGohAyACIAlqIQIgCiEBIAshAEEAIQ4DQCAAIAL9AAAAIAH9AAAA/Y4BIAP9AAAA/Y4BIAT9AAAAIAX9AAAA/Y4B/ZEB/QsAACABQRBqIQEgAkEQaiECIANBEGohAyAEQRBqIQQgBUEQaiEFIABBEGohACAOQQhqIg4gDEgNAAsLAkAgDQ0AQQAoAoSIgIAAIgIgBmohBSACIAdqIQQgAiAIaiEDIAIgCWohAiAKIAxBAXQiAGohASALIABqIQBBACEOA0AgACAC/QAAACAB/QAAAP2OASAD/QAAAP2OASAE/QAAACAF/QAAAP2OAf2RAf0LAAAgAUEQaiEBIAJBEGohAiADQRBqIQMgBEEQaiEEIAVBEGohBSAAQRBqIQAgDkEIaiIOIAxIDQALCwuvAgQCfwF7AX8De0EAIQMCQAJAQQAoApCIgIAAIgRBAU4NAP0MAAAAAAAAAAAAAAAAAAAAACEFDAELQQAoAoyIgIAAIAJBAXRqIQJBACgCiIiAgAAiBiABQQF0aiEBIAYgAEEBdGohACAEQQF0IQb9DAAAAAAAAAAAAAAAAAAAAAAhBQNAIAD9AAAA/QwAAAAAAAAAAAAAAAAAAAAAIgf9mAH9DP8A/wD/AP8A/wD/AP8A/wAiCP2WASIJIAL9AAAA/ZUBIAn9ugEgBf2uASAB/QAAACAH/ZgBIAj9lgEiBSACIAZq/QAAAP2VASAF/boB/a4BIQUgAEEQaiEAIAFBEGohASACQRBqIQIgA0EIaiIDIARIDQALCyAF/RsAIAX9GwFqIAX9GwJqIAX9GwNqCw==';
}

//}}}

