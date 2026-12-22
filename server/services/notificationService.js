const User = require("../models/User");
const Notification = require("../models/Notification");

const createNotificationsForAllUsers = async ({
  type,
  title,
  message,
  relatedSale = null,
  relatedProduct = null,
  session,
}) => {
  const users = await User.find({})
    .select("_id")
    .session(session);

  if (users.length === 0) {
    return;
  }

  const notifications = users.map((user) => ({
    user: user._id,
    type,
    title,
    message,
    relatedSale,
    relatedProduct,
  }));

  await Notification.insertMany(notifications, { session });
};

module.exports = {
  createNotificationsForAllUsers,
};