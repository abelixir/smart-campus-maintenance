jest.mock('../src/models/User');
jest.mock('../src/models/Category');
jest.mock('../src/models/Location');
jest.mock('../src/models/Complaint');

const User = require('../src/models/User');
const Category = require('../src/models/Category');
const { updateTechnician } = require('../src/controllers/setupController');

const makeRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

const run = async (role, body) => {
  const technician = { skills: ['Plumbing'], isAvailable: true, save: jest.fn() };
  User.findOne.mockResolvedValue(technician);
  const existing = [{ name: 'Plumbing' }, { name: 'HVAC' }];
  Category.find.mockImplementation((query) => ({
    select: jest.fn().mockResolvedValue(existing.filter((c) => query.name.$in.includes(c.name))),
  }));

  const res = makeRes();
  await updateTechnician({ params: { id: 't1' }, user: { role }, body }, res, jest.fn());
  return { res, technician };
};

describe('updateTechnician', () => {
  test('a supervisor can change availability', async () => {
    const { res, technician } = await run('supervisor', { isAvailable: false });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(technician.isAvailable).toBe(false);
    expect(technician.save).toHaveBeenCalled();
  });

  test('a supervisor cannot change skills', async () => {
    const { res, technician } = await run('supervisor', { skills: ['HVAC'] });
    expect(res.status).toHaveBeenCalledWith(403);
    expect(technician.save).not.toHaveBeenCalled();
  });

  test('an admin can change skills, and unknown categories are dropped', async () => {
    const { res, technician } = await run('admin', { skills: ['HVAC', 'Made-up'] });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(technician.skills).toEqual(['HVAC']);
  });
});