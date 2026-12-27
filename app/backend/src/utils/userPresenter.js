export function presentUser(user) {
    const source = typeof user.toObject === 'function' ? user.toObject() : user;
    const scored = source.scoredPredictions || 0;
    const correct = source.correctPredictions || 0;

    return {
        id: source._id?.toString() || source.id,
        name: source.name,
        username: source.username,
        email: source.email,
        avatar: source.avatar || '',
        role: source.role,
        totalPoints: source.totalPoints || 0,
        correctPredictions: correct,
        scoredPredictions: scored,
        accuracy: scored > 0 ? Number(((correct / scored) * 100).toFixed(1)) : 0,
        createdAt: source.createdAt,
        updatedAt: source.updatedAt,
    };
}