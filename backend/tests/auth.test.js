const { protect, authorize } = require('../src/middleware/auth');

const makeRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('protect', () => {
  test('rejects requests without a token', async () => {
    const res = makeRes();
    const next = jest.fn();
    await protect({ headers: {} }, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test('rejects an invalid token', async () => {
    process.env.JWT_SECRET = 'test-secret';
    const res = makeRes();
    const next = jest.fn();
    await protect({ headers: { authorization: 'Bearer not-a-real-token' } }, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});

describe('authorize', () => {
  const run = (role, allowed) => {
    const res = makeRes();
    const next = jest.fn();
    authorize(...allowed)({ user: { role } }, res, next);
    return { res, next };
  };

  test('lets an allowed role through', () => {
    expect(run('supervisor', ['supervisor', 'admin']).next).toHaveBeenCalled();
  });

  test('blocks a reporter from supervisor actions', () => {
    const { res, next } = run('reporter', ['supervisor', 'admin']);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test('blocks a technician from admin actions', () => {
    expect(run('technician', ['admin']).res.status).toHaveBeenCalledWith(403);
  });

  test('returns 401 when there is no user', () => {
    const res = makeRes();
    authorize('admin')({}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(401);
  });
});