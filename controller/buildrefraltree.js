// utils/buildTree.js
async function buildReferralTree(userId, Referer) {
  const user = await Referer.findOne({
    where: { user_id: userId },
    raw: true,
    nest: true
  });

  if (!user) return null;

  const children = await Referer.findAll({
    where: { referred_by: userId },
    raw: true,
    nest: true
  });

  user.referrals = [];

  for (const child of children) {
    const childTree = await buildReferralTree(child.user_id, Referer);
    user.referrals.push(childTree);
  }

  return user;
}

module.exports = { buildReferralTree };
