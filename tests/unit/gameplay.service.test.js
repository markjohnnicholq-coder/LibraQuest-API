// UNIT tests of the gameplay rules (src/services/gameplay.service.js).
// jest.mock replaces every repository and the database with fakes, so these tests
// run in milliseconds and check only the rules, in the guide's order.
jest.mock('../../src/models', () => ({ sequelize: { transaction: jest.fn() } }));
jest.mock('../../src/services/game-session.service');
jest.mock('../../src/repositories/player.repository');
jest.mock('../../src/repositories/question.repository');
jest.mock('../../src/repositories/answer.repository');

const { sequelize } = require('../../src/models');
const gameSessionService = require('../../src/services/game-session.service');
const playerRepository = require('../../src/repositories/player.repository');
const questionRepository = require('../../src/repositories/question.repository');
const answerRepository = require('../../src/repositories/answer.repository');
const gameplayService = require('../../src/services/gameplay.service');

const user = { user_id: 7, school_id: '2099-0004', role: 'PLAYER' };
const question = { question_id: 31, choices: ['A', 'B', 'C'], correct_index: 1, time_limit_sec: 20 };
const session = (changes = {}) => ({
  session_id: 3,
  host_id: 1,
  question_set_id: 9,
  status: 'ACTIVE',
  current_position: 1,
  question_started_at: new Date(),
  ...changes,
});

beforeEach(() => {
  jest.resetAllMocks();
  gameSessionService.findOrFail.mockResolvedValue(session());
  playerRepository.findSeat.mockResolvedValue({ player_id: 5 });
  questionRepository.findAtPosition.mockResolvedValue(question);
  questionRepository.countBySet.mockResolvedValue(2);
});

describe('answer', () => {
  test('a caller without a seat is refused with 403, and no answer is recorded', async () => {
    playerRepository.findSeat.mockResolvedValue(null);
    await expect(gameplayService.answer('482913', { question_id: 31, choice_id: 2 }, user))
      .rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
    expect(answerRepository.create).not.toHaveBeenCalled();
    expect(sequelize.transaction).not.toHaveBeenCalled();
  });

  test('a game that is not ACTIVE answers 409 before anything else', async () => {
    gameSessionService.findOrFail.mockResolvedValue(session({ status: 'LOBBY' }));
    await expect(gameplayService.answer('482913', { question_id: 31, choice_id: 2 }, user))
      .rejects.toMatchObject({ status: 409, code: 'SESSION_NOT_RUNNING' });
    expect(playerRepository.findSeat).not.toHaveBeenCalled();
  });

  test('a question that is not on screen answers 409', async () => {
    await expect(gameplayService.answer('482913', { question_id: 99, choice_id: 2 }, user))
      .rejects.toMatchObject({ status: 409, code: 'NOT_CURRENT_QUESTION' });
    expect(answerRepository.create).not.toHaveBeenCalled();
  });

  test('a choice the question does not have answers 400', async () => {
    await expect(gameplayService.answer('482913', { question_id: 31, choice_id: 4 }, user))
      .rejects.toMatchObject({ status: 400, code: 'INVALID_CHOICE' });
    expect(answerRepository.create).not.toHaveBeenCalled();
  });

  test('a correct answer saves choice_id - 1 and adds the stars in one transaction', async () => {
    const t = {};
    sequelize.transaction.mockImplementation((work) => work(t));
    answerRepository.countByPlayer.mockResolvedValue(1);
    playerRepository.findById.mockResolvedValue({ total_stars: 100, finished_at: null });

    const result = await gameplayService.answer('482913', { question_id: 31, choice_id: 2 }, user);

    expect(answerRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ player_id: 5, question_id: 31, choice_index: 1, correct: true }),
      { transaction: t }
    );
    expect(playerRepository.addStars).toHaveBeenCalledWith(5, result.points, { transaction: t });
    expect(playerRepository.markFinished).not.toHaveBeenCalled(); // 1 of 2 answered
    expect(result).toMatchObject({ correct: true, completed: false });
    expect(result.points).toBeGreaterThanOrEqual(50);
  });

  test('the last answer marks the player as finished', async () => {
    sequelize.transaction.mockImplementation((work) => work({}));
    answerRepository.countByPlayer.mockResolvedValue(2);
    playerRepository.findById.mockResolvedValue({ total_stars: 0, finished_at: new Date() });

    const result = await gameplayService.answer('482913', { question_id: 31, choice_id: 1 }, user);

    expect(playerRepository.addStars).not.toHaveBeenCalled(); // wrong: 0 stars to add
    expect(playerRepository.markFinished).toHaveBeenCalled();
    expect(result).toMatchObject({ correct: false, points: 0, completed: true });
  });
});

describe('rank', () => {
  test('equal stars share a rank: 1, 2, 2, 4', () => {
    const p = (nickname, stars) => ({ nickname, total_stars: stars, finished_at: null });
    const ranked = gameplayService.rank([p('Ana', 300), p('Ben', 200), p('Cy', 200), p('Di', 100)]);
    expect(ranked.map((r) => r.rank)).toEqual([1, 2, 2, 4]);
  });
});
