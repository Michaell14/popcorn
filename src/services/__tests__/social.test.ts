import {
  toggleLike,
  addComment,
  getPostComments,
  deleteComment,
  followUser,
  unfollowUser,
  isFollowing,
  getFollowersCount,
  getFollowingCount,
  getFollowers,
  getFollowing,
} from '../social';
import { supabase } from '../supabase';

// Mock Supabase
jest.mock('../supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

describe('Social Service - toggleLike', () => {
  const mockActivityId = 'activity-123';
  const mockUserId = 'user-456';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should add a like when user has not liked yet', async () => {
    // Mock: no existing like
    const mockFrom = jest.fn().mockReturnThis();
    const mockSelect = jest.fn().mockReturnThis();
    const mockEq = jest.fn().mockReturnThis();
    const mockMaybeSingle = jest.fn().mockResolvedValue({ data: null, error: null });
    const mockInsert = jest.fn().mockResolvedValue({ data: {}, error: null });
    const mockDelete = jest.fn();

    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'post_likes') {
        return {
          select: mockSelect,
          insert: mockInsert,
          delete: mockDelete,
        };
      }
    });

    mockSelect.mockReturnValue({
      eq: mockEq,
    });

    mockEq.mockImplementation((field: string, value: string) => {
      if (field === 'activity_id') {
        return {
          eq: jest.fn().mockReturnValue({
            maybeSingle: mockMaybeSingle,
          }),
        };
      }
    });

    const result = await toggleLike(mockActivityId, mockUserId);

    expect(result.success).toBe(true);
    expect(result.isLiked).toBe(true);
    expect(mockInsert).toHaveBeenCalledWith({
      activity_id: mockActivityId,
      user_id: mockUserId,
    });
    expect(mockDelete).not.toHaveBeenCalled();
  });

  it('should remove a like when user has already liked', async () => {
    // Mock: existing like
    const existingLike = { id: 'like-789' };
    const mockFrom = jest.fn().mockReturnThis();
    const mockSelect = jest.fn().mockReturnThis();
    const mockEq = jest.fn().mockReturnThis();
    const mockMaybeSingle = jest.fn().mockResolvedValue({ data: existingLike, error: null });
    const mockInsert = jest.fn();
    const mockDelete = jest.fn().mockReturnThis();
    const mockDeleteEq = jest.fn().mockReturnThis();

    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'post_likes') {
        return {
          select: mockSelect,
          insert: mockInsert,
          delete: () => ({
            eq: mockDeleteEq,
          }),
        };
      }
    });

    mockSelect.mockReturnValue({
      eq: mockEq,
    });

    mockEq.mockImplementation((field: string, value: string) => {
      if (field === 'activity_id') {
        return {
          eq: jest.fn().mockReturnValue({
            maybeSingle: mockMaybeSingle,
          }),
        };
      }
    });

    mockDeleteEq.mockImplementation((field: string, value: string) => {
      if (field === 'user_id') {
        return { data: null, error: null };
      }
      return { eq: mockDeleteEq };
    });

    const result = await toggleLike(mockActivityId, mockUserId);

    expect(result.success).toBe(true);
    expect(result.isLiked).toBe(false);
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it('should handle errors gracefully', async () => {
    const mockError = new Error('Database error');
    const mockFrom = jest.fn().mockReturnThis();
    const mockSelect = jest.fn().mockReturnThis();
    const mockEq = jest.fn().mockReturnThis();
    const mockMaybeSingle = jest.fn().mockResolvedValue({ data: null, error: mockError });

    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'post_likes') {
        return {
          select: mockSelect,
        };
      }
    });

    mockSelect.mockReturnValue({
      eq: mockEq,
    });

    mockEq.mockImplementation((field: string, value: string) => {
      if (field === 'activity_id') {
        return {
          eq: jest.fn().mockReturnValue({
            maybeSingle: mockMaybeSingle,
          }),
        };
      }
    });

    const result = await toggleLike(mockActivityId, mockUserId);

    expect(result.success).toBe(false);
    expect(result.error).toBe('Database error');
  });
});

describe('Social Service - addComment', () => {
  const mockActivityId = 'activity-123';
  const mockUserId = 'user-456';
  const mockText = 'This is a test comment';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should add a comment successfully', async () => {
    const mockComment = {
      id: 'comment-789',
      activity_id: mockActivityId,
      user_id: mockUserId,
      text: mockText,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      users: {
        id: mockUserId,
        username: 'testuser',
        display_name: 'Test User',
        avatar_url: null,
      },
    };

    const mockFrom = jest.fn().mockReturnThis();
    const mockInsert = jest.fn().mockReturnThis();
    const mockSelect = jest.fn().mockReturnThis();
    const mockSingle = jest.fn().mockResolvedValue({ data: mockComment, error: null });

    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'post_comments') {
        return {
          insert: mockInsert,
        };
      }
    });

    mockInsert.mockReturnValue({
      select: mockSelect,
    });

    mockSelect.mockReturnValue({
      single: mockSingle,
    });

    const result = await addComment(mockActivityId, mockUserId, mockText);

    expect(result.comment).toEqual(mockComment);
    expect(result.error).toBeNull();
    expect(mockInsert).toHaveBeenCalledWith({
      activity_id: mockActivityId,
      user_id: mockUserId,
      text: mockText,
    });
  });

  it('should reject empty comments', async () => {
    const mockError = new Error('Comment text cannot be empty');
    const mockFrom = jest.fn().mockReturnThis();
    const mockInsert = jest.fn().mockReturnThis();
    const mockSelect = jest.fn().mockReturnThis();
    const mockSingle = jest.fn().mockRejectedValue(mockError);

    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'post_comments') {
        return {
          insert: mockInsert,
        };
      }
    });

    mockInsert.mockReturnValue({
      select: mockSelect,
    });

    mockSelect.mockReturnValue({
      single: mockSingle,
    });

    const result = await addComment(mockActivityId, mockUserId, '');

    expect(result.comment).toBeNull();
    expect(result.error).toBe('Comment text cannot be empty');
  });
});

describe('Social Service - getPostComments', () => {
  const mockActivityId = 'activity-123';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should fetch comments for a post', async () => {
    const mockComments = [
      {
        id: 'comment-1',
        activity_id: mockActivityId,
        user_id: 'user-1',
        text: 'First comment',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        users: {
          id: 'user-1',
          username: 'user1',
          display_name: 'User One',
          avatar_url: null,
        },
      },
      {
        id: 'comment-2',
        activity_id: mockActivityId,
        user_id: 'user-2',
        text: 'Second comment',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        users: {
          id: 'user-2',
          username: 'user2',
          display_name: 'User Two',
          avatar_url: null,
        },
      },
    ];

    const mockFrom = jest.fn().mockReturnThis();
    const mockSelect = jest.fn().mockReturnThis();
    const mockEq = jest.fn().mockReturnThis();
    const mockOrder = jest.fn().mockResolvedValue({ data: mockComments, error: null });

    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'post_comments') {
        return {
          select: mockSelect,
        };
      }
    });

    mockSelect.mockReturnValue({
      eq: mockEq,
    });

    mockEq.mockReturnValue({
      order: mockOrder,
    });

    const result = await getPostComments(mockActivityId);

    expect(result.comments).toEqual(mockComments);
    expect(result.error).toBeNull();
    expect(mockEq).toHaveBeenCalledWith('activity_id', mockActivityId);
    expect(mockOrder).toHaveBeenCalledWith('created_at', { ascending: true });
  });

  it('should return empty array when no comments exist', async () => {
    const mockFrom = jest.fn().mockReturnThis();
    const mockSelect = jest.fn().mockReturnThis();
    const mockEq = jest.fn().mockReturnThis();
    const mockOrder = jest.fn().mockResolvedValue({ data: [], error: null });

    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'post_comments') {
        return {
          select: mockSelect,
        };
      }
    });

    mockSelect.mockReturnValue({
      eq: mockEq,
    });

    mockEq.mockReturnValue({
      order: mockOrder,
    });

    const result = await getPostComments(mockActivityId);

    expect(result.comments).toEqual([]);
    expect(result.error).toBeNull();
  });
});

describe('Social Service - deleteComment', () => {
  const mockCommentId = 'comment-123';
  const mockUserId = 'user-456';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should delete a comment successfully', async () => {
    const mockFrom = jest.fn().mockReturnThis();
    const mockDelete = jest.fn().mockReturnThis();
    const mockEq = jest.fn().mockReturnThis();

    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'post_comments') {
        return {
          delete: mockDelete,
        };
      }
    });

    mockDelete.mockReturnValue({
      eq: mockEq,
    });

    mockEq.mockImplementation((field: string, value: string) => {
      if (field === 'user_id') {
        return { data: null, error: null };
      }
      return { eq: mockEq };
    });

    const result = await deleteComment(mockCommentId, mockUserId);

    expect(result.success).toBe(true);
    expect(result.error).toBeNull();
  });

  it('should prevent deleting comments from other users', async () => {
    const mockError = new Error('Not authorized');
    const mockFrom = jest.fn().mockReturnThis();
    const mockDelete = jest.fn().mockReturnThis();
    const mockEq = jest.fn().mockReturnThis();

    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'post_comments') {
        return {
          delete: mockDelete,
        };
      }
    });

    mockDelete.mockReturnValue({
      eq: mockEq,
    });

    mockEq.mockImplementation((field: string, value: string) => {
      if (field === 'user_id') {
        return { data: null, error: mockError };
      }
      return { eq: mockEq };
    });

    const result = await deleteComment(mockCommentId, mockUserId);

    expect(result.success).toBe(false);
    expect(result.error).toBe('Not authorized');
  });
});

// ============================================================
// FOLLOW SYSTEM TESTS
// ============================================================

describe('Follow System - followUser', () => {
  const mockCurrentUserId = 'user-123';
  const mockTargetUserId = 'user-456';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should follow a user successfully', async () => {
    const mockInsert = jest.fn().mockResolvedValue({ error: null });

    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'follows') {
        return {
          insert: mockInsert,
        };
      }
    });

    const result = await followUser(mockCurrentUserId, mockTargetUserId);

    expect(result.success).toBe(true);
    expect(result.error).toBeNull();
    expect(mockInsert).toHaveBeenCalledWith({
      follower_id: mockCurrentUserId,
      following_id: mockTargetUserId,
    });
  });

  it('should handle errors when follow fails', async () => {
    const mockError = { message: 'Duplicate follow' };
    const mockInsert = jest.fn().mockResolvedValue({ error: mockError });

    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'follows') {
        return {
          insert: mockInsert,
        };
      }
    });

    const result = await followUser(mockCurrentUserId, mockTargetUserId);

    expect(result.success).toBe(false);
    expect(result.error).toBe('Duplicate follow');
  });
});

describe('Follow System - unfollowUser', () => {
  const mockCurrentUserId = 'user-123';
  const mockTargetUserId = 'user-456';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should unfollow a user successfully', async () => {
    const mockDelete = jest.fn().mockReturnThis();
    const mockEq = jest.fn().mockReturnThis();
    const mockEq2 = jest.fn().mockResolvedValue({ error: null });

    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'follows') {
        return {
          delete: mockDelete,
        };
      }
    });

    mockDelete.mockReturnValue({ eq: mockEq });
    mockEq.mockReturnValue({ eq: mockEq2 });

    const result = await unfollowUser(mockCurrentUserId, mockTargetUserId);

    expect(result.success).toBe(true);
    expect(result.error).toBeNull();
  });
});

describe('Follow System - isFollowing', () => {
  const mockCurrentUserId = 'user-123';
  const mockTargetUserId = 'user-456';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return true when user is following', async () => {
    const mockSelect = jest.fn().mockReturnThis();
    const mockEq = jest.fn().mockReturnThis();
    const mockEq2 = jest.fn().mockReturnThis();
    const mockMaybeSingle = jest.fn().mockResolvedValue({
      data: { id: 'follow-789' },
      error: null,
    });

    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'follows') {
        return {
          select: mockSelect,
        };
      }
    });

    mockSelect.mockReturnValue({ eq: mockEq });
    mockEq.mockReturnValue({ eq: mockEq2 });
    mockEq2.mockReturnValue({ maybeSingle: mockMaybeSingle });

    const result = await isFollowing(mockCurrentUserId, mockTargetUserId);

    expect(result.isFollowing).toBe(true);
    expect(result.error).toBeNull();
  });

  it('should return false when user is not following', async () => {
    const mockSelect = jest.fn().mockReturnThis();
    const mockEq = jest.fn().mockReturnThis();
    const mockEq2 = jest.fn().mockReturnThis();
    const mockMaybeSingle = jest.fn().mockResolvedValue({
      data: null,
      error: null,
    });

    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'follows') {
        return {
          select: mockSelect,
        };
      }
    });

    mockSelect.mockReturnValue({ eq: mockEq });
    mockEq.mockReturnValue({ eq: mockEq2 });
    mockEq2.mockReturnValue({ maybeSingle: mockMaybeSingle });

    const result = await isFollowing(mockCurrentUserId, mockTargetUserId);

    expect(result.isFollowing).toBe(false);
    expect(result.error).toBeNull();
  });
});

describe('Follow System - getFollowersCount', () => {
  const mockUserId = 'user-123';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return correct followers count', async () => {
    const mockSelect = jest.fn().mockReturnThis();
    const mockEq = jest.fn().mockResolvedValue({
      count: 42,
      error: null,
    });

    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'follows') {
        return {
          select: mockSelect,
        };
      }
    });

    mockSelect.mockReturnValue({ eq: mockEq });

    const result = await getFollowersCount(mockUserId);

    expect(result.count).toBe(42);
    expect(result.error).toBeNull();
    expect(mockSelect).toHaveBeenCalledWith('*', { count: 'exact', head: true });
  });

  it('should return 0 when count is null', async () => {
    const mockSelect = jest.fn().mockReturnThis();
    const mockEq = jest.fn().mockResolvedValue({
      count: null,
      error: null,
    });

    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'follows') {
        return {
          select: mockSelect,
        };
      }
    });

    mockSelect.mockReturnValue({ eq: mockEq });

    const result = await getFollowersCount(mockUserId);

    expect(result.count).toBe(0);
  });
});

describe('Follow System - getFollowingCount', () => {
  const mockUserId = 'user-123';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return correct following count', async () => {
    const mockSelect = jest.fn().mockReturnThis();
    const mockEq = jest.fn().mockResolvedValue({
      count: 24,
      error: null,
    });

    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'follows') {
        return {
          select: mockSelect,
        };
      }
    });

    mockSelect.mockReturnValue({ eq: mockEq });

    const result = await getFollowingCount(mockUserId);

    expect(result.count).toBe(24);
    expect(result.error).toBeNull();
  });
});

describe('Follow System - getFollowers', () => {
  const mockUserId = 'user-123';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return list of followers with user data', async () => {
    const mockFollowers = [
      {
        follower_id: 'user-456',
        users: {
          id: 'user-456',
          username: 'follower1',
          display_name: 'Follower One',
          avatar_url: 'https://example.com/avatar1.jpg',
          bio: 'Bio 1',
        },
      },
      {
        follower_id: 'user-789',
        users: {
          id: 'user-789',
          username: 'follower2',
          display_name: 'Follower Two',
          avatar_url: null,
          bio: null,
        },
      },
    ];

    const mockSelect = jest.fn().mockReturnThis();
    const mockEq = jest.fn().mockReturnThis();
    const mockOrder = jest.fn().mockResolvedValue({
      data: mockFollowers,
      error: null,
    });

    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'follows') {
        return {
          select: mockSelect,
        };
      }
    });

    mockSelect.mockReturnValue({ eq: mockEq });
    mockEq.mockReturnValue({ order: mockOrder });

    const result = await getFollowers(mockUserId);

    expect(result.followers).toHaveLength(2);
    expect(result.followers[0].username).toBe('follower1');
    expect(result.followers[1].username).toBe('follower2');
    expect(result.error).toBeNull();
  });

  it('should return empty array when no followers', async () => {
    const mockSelect = jest.fn().mockReturnThis();
    const mockEq = jest.fn().mockReturnThis();
    const mockOrder = jest.fn().mockResolvedValue({
      data: [],
      error: null,
    });

    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'follows') {
        return {
          select: mockSelect,
        };
      }
    });

    mockSelect.mockReturnValue({ eq: mockEq });
    mockEq.mockReturnValue({ order: mockOrder });

    const result = await getFollowers(mockUserId);

    expect(result.followers).toHaveLength(0);
  });
});

describe('Follow System - getFollowing', () => {
  const mockUserId = 'user-123';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return list of users being followed', async () => {
    const mockFollowing = [
      {
        following_id: 'user-456',
        users: {
          id: 'user-456',
          username: 'following1',
          display_name: 'Following One',
          avatar_url: 'https://example.com/avatar1.jpg',
          bio: 'Movie lover',
        },
      },
    ];

    const mockSelect = jest.fn().mockReturnThis();
    const mockEq = jest.fn().mockReturnThis();
    const mockOrder = jest.fn().mockResolvedValue({
      data: mockFollowing,
      error: null,
    });

    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'follows') {
        return {
          select: mockSelect,
        };
      }
    });

    mockSelect.mockReturnValue({ eq: mockEq });
    mockEq.mockReturnValue({ order: mockOrder });

    const result = await getFollowing(mockUserId);

    expect(result.following).toHaveLength(1);
    expect(result.following[0].username).toBe('following1');
    expect(result.error).toBeNull();
  });

  it('should return empty array when not following anyone', async () => {
    const mockSelect = jest.fn().mockReturnThis();
    const mockEq = jest.fn().mockReturnThis();
    const mockOrder = jest.fn().mockResolvedValue({
      data: [],
      error: null,
    });

    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'follows') {
        return {
          select: mockSelect,
        };
      }
    });

    mockSelect.mockReturnValue({ eq: mockEq });
    mockEq.mockReturnValue({ order: mockOrder });

    const result = await getFollowing(mockUserId);

    expect(result.following).toHaveLength(0);
  });
});
