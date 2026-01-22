import Manuscript from '../models/Manuscript.js';

export const createManuscript = async (req, res) => {
  try {
    const { title, genre, target_word_count } = req.body;

    if (!title) {
      return res.status(400).json({
        error: { message: 'Title is required' }
      });
    }

    const manuscript = await Manuscript.create(req.user.id, {
      title,
      genre,
      target_word_count
    });

    res.status(201).json({
      message: 'Manuscript created successfully',
      manuscript
    });
  } catch (error) {
    console.error('Create manuscript error:', error);
    res.status(500).json({
      error: { message: 'Failed to create manuscript' }
    });
  }
};

export const getManuscripts = async (req, res) => {
  try {
    const manuscripts = await Manuscript.findByUserId(req.user.id);

    res.json({ manuscripts });
  } catch (error) {
    console.error('Get manuscripts error:', error);
    res.status(500).json({
      error: { message: 'Failed to get manuscripts' }
    });
  }
};

export const getManuscript = async (req, res) => {
  try {
    const { id } = req.params;

    const manuscript = await Manuscript.findById(id, req.user.id);

    if (!manuscript) {
      return res.status(404).json({
        error: { message: 'Manuscript not found' }
      });
    }

    res.json({ manuscript });
  } catch (error) {
    console.error('Get manuscript error:', error);
    res.status(500).json({
      error: { message: 'Failed to get manuscript' }
    });
  }
};

export const updateManuscript = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const manuscript = await Manuscript.update(id, req.user.id, updates);

    if (!manuscript) {
      return res.status(404).json({
        error: { message: 'Manuscript not found' }
      });
    }

    res.json({
      message: 'Manuscript updated successfully',
      manuscript
    });
  } catch (error) {
    console.error('Update manuscript error:', error);
    res.status(500).json({
      error: { message: 'Failed to update manuscript' }
    });
  }
};

export const deleteManuscript = async (req, res) => {
  try {
    const { id } = req.params;

    const manuscript = await Manuscript.delete(id, req.user.id);

    if (!manuscript) {
      return res.status(404).json({
        error: { message: 'Manuscript not found' }
      });
    }

    res.json({
      message: 'Manuscript deleted successfully'
    });
  } catch (error) {
    console.error('Delete manuscript error:', error);
    res.status(500).json({
      error: { message: 'Failed to delete manuscript' }
    });
  }
};

export const getNodes = async (req, res) => {
  try {
    const { id } = req.params;

    const nodes = await Manuscript.getNodes(id, req.user.id);

    if (nodes === null) {
      return res.status(404).json({
        error: { message: 'Manuscript not found' }
      });
    }

    res.json({ nodes });
  } catch (error) {
    console.error('Get nodes error:', error);
    res.status(500).json({
      error: { message: 'Failed to get nodes' }
    });
  }
};
