import { OutfitHistory } from "../models/OutfitHistory.js";

export const getHistory = async (req, res) => {
  try {
    const userId = req.user._id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;


    const history = await OutfitHistory.find({ user: userId })
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const totalDocs = await OutfitHistory.countDocuments({ user: userId });
    const hasMore = totalDocs > (skip + history.length);

    res.json({
      success: true,
      data: history,
      pagination: {
        page,
        limit,
        hasMore
      }
    });

  } catch (error) {
    console.error("History Error:", error);
    res.status(500).json({ error: "Failed to fetch history" });
  }
};

export const deleteHistoryItem = async (req, res) => {
  try {
    const { id } = req.params;
    await OutfitHistory.findOneAndDelete({ _id: id, user: req.user._id });
    res.json({ success: true, msg: "Entry deleted" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete" });
  }
};