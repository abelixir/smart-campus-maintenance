const Notification = require('../models/Notification');
const User = require('../models/User');

const notify = async (userIds, message, complaint) => {
  const ids = [...new Set(userIds.filter(Boolean).map(String))];
  if (!ids.length) return;

  await Notification.insertMany(ids.map((user) => ({ user, message, complaint })));
};

const notifyRoles = async (roles, message, complaint) => {
  const users = await User.find({ role: { $in: roles }, isActive: true }).select('_id');
  await notify(users.map((u) => u._id), message, complaint);
};

module.exports = { notify, notifyRoles };