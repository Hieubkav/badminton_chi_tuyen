import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";

const sport = v.literal("badminton");

const matchLevel = v.union(
  v.literal("beginner"),
  v.literal("medium"),
  v.literal("advanced"),
  v.literal("all")
);

const matchStatus = v.union(
  v.literal("open"),
  v.literal("full"),
  v.literal("cancelled"),
  v.literal("completed")
);

const participantStatus = v.union(
  v.literal("pending"),
  v.literal("approved"),
  v.literal("rejected"),
  v.literal("cancelled")
);

const participantDoc = v.object({
  _creationTime: v.number(),
  _id: v.id("matchParticipants"),
  matchId: v.id("matches"),
  customerId: v.id("customers"),
  customerName: v.string(),
  customerAvatar: v.optional(v.string()),
  status: participantStatus,
  joinedAt: v.number(),
  decidedAt: v.optional(v.number()),
  decidedBy: v.optional(v.id("customers")),
});

const participantWithProfileDoc = v.object({
  _creationTime: v.number(),
  _id: v.id("matchParticipants"),
  matchId: v.id("matches"),
  customerId: v.id("customers"),
  customerName: v.string(),
  customerAvatar: v.optional(v.string()),
  status: participantStatus,
  joinedAt: v.number(),
  decidedAt: v.optional(v.number()),
  decidedBy: v.optional(v.id("customers")),
  reliabilityScore: v.number(),
});

const publicMatchItemDoc = v.object({
  _creationTime: v.number(),
  _id: v.id("matches"),
  sport,
  hostId: v.id("customers"),
  hostName: v.string(),
  title: v.string(),
  locationName: v.string(),
  address: v.optional(v.string()),
  district: v.string(),
  latitude: v.optional(v.number()),
  longitude: v.optional(v.number()),
  startTime: v.number(),
  endTime: v.number(),
  maxPlayers: v.number(),
  approvedCount: v.number(),
  pendingCount: v.number(),
  pricePerPlayer: v.number(),
  levelRequired: matchLevel,
  status: matchStatus,
  searchText: v.string(),
  createdAt: v.number(),
  updatedAt: v.number(),
  availableSlots: v.number(),
});

const adminMatchItemDoc = v.object({
  _creationTime: v.number(),
  _id: v.id("matches"),
  sport,
  hostId: v.id("customers"),
  hostName: v.string(),
  title: v.string(),
  locationName: v.string(),
  address: v.optional(v.string()),
  district: v.string(),
  latitude: v.optional(v.number()),
  longitude: v.optional(v.number()),
  startTime: v.number(),
  endTime: v.number(),
  maxPlayers: v.number(),
  approvedCount: v.number(),
  pendingCount: v.number(),
  pricePerPlayer: v.number(),
  levelRequired: matchLevel,
  status: matchStatus,
  searchText: v.string(),
  createdAt: v.number(),
  updatedAt: v.number(),
  availableSlots: v.number(),
  hostPhone: v.string(),
  hostEmail: v.string(),
});

const DEFAULT_RELIABILITY_SCORE = 100;

const trimOptional = (value?: string) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};

const buildSearchText = (args: { district: string; locationName: string; title: string }) =>
  `${args.title} ${args.locationName} ${args.district}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d");

async function resolveCustomerByToken(ctx: QueryCtx | MutationCtx, token: string): Promise<Doc<"customers">> {
  if (!token.startsWith("cus_")) {
    throw new Error("Vui lòng đăng nhập để tiếp tục");
  }

  const session = await ctx.db
    .query("customerSessions")
    .withIndex("by_token", (q) => q.eq("token", token))
    .unique();
  if (!session || session.expiresAt < Date.now()) {
    throw new Error("Phiên đăng nhập không hợp lệ");
  }

  const customer = await ctx.db.get(session.customerId);
  if (!customer || customer.status !== "Active") {
    throw new Error("Tài khoản không hợp lệ");
  }

  return customer;
}

async function resolveOptionalCustomer(ctx: QueryCtx, token?: string): Promise<Doc<"customers"> | null> {
  if (!token) {
    return null;
  }
  try {
    return await resolveCustomerByToken(ctx, token);
  } catch {
    return null;
  }
}

async function ensurePlayerProfile(ctx: MutationCtx, customerId: Id<"customers">) {
  const existing = await ctx.db
    .query("playerProfiles")
    .withIndex("by_customerId", (q) => q.eq("customerId", customerId))
    .unique();
  if (existing) {
    return existing;
  }
  const now = Date.now();
  const id = await ctx.db.insert("playerProfiles", {
    customerId,
    reliabilityScore: DEFAULT_RELIABILITY_SCORE,
    matchesJoined: 0,
    noShowCount: 0,
    createdAt: now,
    updatedAt: now,
  });
  return await ctx.db.get(id);
}

async function getProfileOrDefault(ctx: QueryCtx, customerId: Id<"customers">) {
  const profile = await ctx.db
    .query("playerProfiles")
    .withIndex("by_customerId", (q) => q.eq("customerId", customerId))
    .unique();
  return profile ?? {
    reliabilityScore: DEFAULT_RELIABILITY_SCORE,
  };
}

async function getJoinApprovalMode(ctx: QueryCtx | MutationCtx) {
  const setting = await ctx.db
    .query("moduleSettings")
    .withIndex("by_module_setting", (q) => q.eq("moduleKey", "matches").eq("settingKey", "joinApprovalMode"))
    .unique();
  return setting?.value === "host_approval" ? "host_approval" : "auto_approve";
}

function withAvailableSlots(match: Doc<"matches">) {
  return {
    ...match,
    availableSlots: Math.max(0, match.maxPlayers - match.approvedCount),
  };
}

export const listPublic = query({
  args: {
    district: v.optional(v.string()),
    levelRequired: v.optional(matchLevel),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const limit = Math.min(args.limit ?? 20, 100);
    const district = trimOptional(args.district);
    const search = trimOptional(args.search);
    const level = args.levelRequired === "all" ? undefined : args.levelRequired;
    const now = Date.now();

    if (search) {
      const results = await ctx.db
        .query("matches")
        .withSearchIndex("search_text", (q) => {
          const base = q.search("searchText", search).eq("sport", "badminton").eq("status", "open");
          if (district && level) {
            return base.eq("district", district).eq("levelRequired", level);
          }
          if (district) {
            return base.eq("district", district);
          }
          if (level) {
            return base.eq("levelRequired", level);
          }
          return base;
        })
        .filter((q) => q.gt(q.field("startTime"), now))
        .take(limit);
      return results.map(withAvailableSlots);
    }

    if (district && level) {
      const results = await ctx.db
        .query("matches")
        .withIndex("by_sport_district_level_status_startTime", (q) =>
          q.eq("sport", "badminton").eq("district", district).eq("levelRequired", level).eq("status", "open").gt("startTime", now)
        )
        .take(limit);
      return results.map(withAvailableSlots);
    }

    if (district) {
      const results = await ctx.db
        .query("matches")
        .withIndex("by_sport_district_status_startTime", (q) =>
          q.eq("sport", "badminton").eq("district", district).eq("status", "open").gt("startTime", now)
        )
        .take(limit);
      return results.map(withAvailableSlots);
    }

    if (level) {
      const results = await ctx.db
        .query("matches")
        .withIndex("by_sport_level_status_startTime", (q) =>
          q.eq("sport", "badminton").eq("levelRequired", level).eq("status", "open").gt("startTime", now)
        )
        .take(limit);
      return results.map(withAvailableSlots);
    }

    const results = await ctx.db
      .query("matches")
      .withIndex("by_sport_status_startTime", (q) => q.eq("sport", "badminton").eq("status", "open").gt("startTime", now))
      .take(limit);
    return results.map(withAvailableSlots);
  },
  returns: v.array(publicMatchItemDoc),
});

export const getPublic = query({
  args: {
    id: v.id("matches"),
    token: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const match = await ctx.db.get(args.id);
    if (!match) {
      return null;
    }

    const [viewer, host, approvedParticipants, pendingParticipantsRaw] = await Promise.all([
      resolveOptionalCustomer(ctx, args.token),
      ctx.db.get(match.hostId),
      ctx.db
        .query("matchParticipants")
        .withIndex("by_matchId_status", (q) => q.eq("matchId", args.id).eq("status", "approved"))
        .take(100),
      ctx.db
        .query("matchParticipants")
        .withIndex("by_matchId_status", (q) => q.eq("matchId", args.id).eq("status", "pending"))
        .take(100),
    ]);

    const viewerId = viewer?._id;
    const isHost = viewerId === match.hostId;
    const currentParticipant = viewerId
      ? await ctx.db
          .query("matchParticipants")
          .withIndex("by_matchId_customerId", (q) => q.eq("matchId", args.id).eq("customerId", viewerId))
          .unique()
      : null;
    const hostProfile = await getProfileOrDefault(ctx, match.hostId);
    const participants = await Promise.all(approvedParticipants.map(async (participant) => ({
      ...participant,
      reliabilityScore: (await getProfileOrDefault(ctx, participant.customerId)).reliabilityScore,
    })));
    const pendingParticipants = isHost
      ? await Promise.all(pendingParticipantsRaw.map(async (participant) => ({
          ...participant,
          reliabilityScore: (await getProfileOrDefault(ctx, participant.customerId)).reliabilityScore,
        })))
      : [];

    return {
      currentParticipant,
      host: host
        ? {
            _id: host._id,
            avatar: host.avatar,
            name: host.name,
            reliabilityScore: hostProfile.reliabilityScore,
          }
        : null,
      isHost,
      match: withAvailableSlots(match),
      participants,
      pendingParticipants,
    };
  },
  returns: v.union(
    v.object({
      currentParticipant: v.union(participantDoc, v.null()),
      host: v.union(v.object({
        _id: v.id("customers"),
        avatar: v.optional(v.string()),
        name: v.string(),
        reliabilityScore: v.number(),
      }), v.null()),
      isHost: v.boolean(),
      match: publicMatchItemDoc,
      participants: v.array(participantWithProfileDoc),
      pendingParticipants: v.array(participantWithProfileDoc),
    }),
    v.null()
  ),
});

export const create = mutation({
  args: {
    token: v.string(),
    title: v.string(),
    district: v.string(),
    locationName: v.string(),
    address: v.optional(v.string()),
    provinceCode: v.optional(v.string()),
    provinceName: v.optional(v.string()),
    districtCode: v.optional(v.string()),
    districtName: v.optional(v.string()),
    wardCode: v.optional(v.string()),
    wardName: v.optional(v.string()),
    addressDetail: v.optional(v.string()),
    latitude: v.optional(v.number()),
    longitude: v.optional(v.number()),
    startTime: v.number(),
    endTime: v.number(),
    maxPlayers: v.number(),
    pricePerPlayer: v.number(),
    levelRequired: matchLevel,
  },
  handler: async (ctx, args) => {
    const customer = await resolveCustomerByToken(ctx, args.token);
    await ensurePlayerProfile(ctx, customer._id);

    const title = args.title.trim();
    const locationName = args.locationName.trim();
    const district = (args.districtName || args.provinceName || args.district).trim();
    if (!title || !locationName || !district) {
      throw new Error("Vui lòng nhập đủ tiêu đề, sân và khu vực (Quận/Huyện hoặc Tỉnh/Thành)");
    }
    if (args.maxPlayers < 1 || args.maxPlayers > 20) {
      throw new Error("Số người cần tuyển phải từ 1 đến 20");
    }
    if (args.endTime <= args.startTime) {
      throw new Error("Giờ kết thúc phải sau giờ bắt đầu");
    }
    if (args.pricePerPlayer < 0) {
      throw new Error("Chi phí không hợp lệ");
    }

    const now = Date.now();
    if (args.startTime <= now) {
      throw new Error("Giờ bắt đầu phải ở trong tương lai");
    }

    return await ctx.db.insert("matches", {
      sport: "badminton",
      hostId: customer._id,
      hostName: customer.name,
      title,
      locationName,
      address: trimOptional(args.address),
      district,
      provinceCode: trimOptional(args.provinceCode),
      provinceName: trimOptional(args.provinceName),
      districtCode: trimOptional(args.districtCode),
      districtName: trimOptional(args.districtName),
      wardCode: trimOptional(args.wardCode),
      wardName: trimOptional(args.wardName),
      addressDetail: trimOptional(args.addressDetail),
      latitude: args.latitude,
      longitude: args.longitude,
      startTime: args.startTime,
      endTime: args.endTime,
      maxPlayers: Math.round(args.maxPlayers),
      approvedCount: 0,
      pendingCount: 0,
      pricePerPlayer: Math.round(args.pricePerPlayer),
      levelRequired: args.levelRequired,
      status: "open",
      searchText: buildSearchText({ district, locationName, title }),
      createdAt: now,
      updatedAt: now,
    });
  },
  returns: v.id("matches"),
});

export const join = mutation({
  args: {
    matchId: v.id("matches"),
    token: v.string(),
  },
  handler: async (ctx, args) => {
    const customer = await resolveCustomerByToken(ctx, args.token);
    await ensurePlayerProfile(ctx, customer._id);

    const match = await ctx.db.get(args.matchId);
    if (!match || match.status !== "open") {
      throw new Error("Kèo không còn nhận người tham gia");
    }
    if (match.hostId === customer._id) {
      throw new Error("Chủ kèo không cần tham gia lại");
    }

    const existing = await ctx.db
      .query("matchParticipants")
      .withIndex("by_matchId_customerId", (q) => q.eq("matchId", args.matchId).eq("customerId", customer._id))
      .unique();
    if (existing && existing.status !== "cancelled" && existing.status !== "rejected") {
      throw new Error("Bạn đã gửi yêu cầu tham gia kèo này");
    }
    if (match.approvedCount >= match.maxPlayers) {
      throw new Error("Kèo đã đủ người");
    }

    const joinApprovalMode = await getJoinApprovalMode(ctx);
    const status: "pending" | "approved" = joinApprovalMode === "host_approval" ? "pending" : "approved";
    const now = Date.now();

    if (existing) {
      await ctx.db.patch(existing._id, {
        customerAvatar: customer.avatar,
        customerName: customer.name,
        joinedAt: now,
        status,
      });
    } else {
      await ctx.db.insert("matchParticipants", {
        matchId: args.matchId,
        customerId: customer._id,
        customerName: customer.name,
        customerAvatar: customer.avatar,
        status,
        joinedAt: now,
      });
    }

    const approvedCount = match.approvedCount + (status === "approved" ? 1 : 0);
    const pendingCount = match.pendingCount + (status === "pending" ? 1 : 0);
    await ctx.db.patch(args.matchId, {
      approvedCount,
      pendingCount,
      status: approvedCount >= match.maxPlayers ? "full" : "open",
      updatedAt: now,
    });

    return { status };
  },
  returns: v.object({ status: v.union(v.literal("pending"), v.literal("approved")) }),
});

export const decideParticipant = mutation({
  args: {
    matchId: v.id("matches"),
    participantId: v.id("matchParticipants"),
    status: v.union(v.literal("approved"), v.literal("rejected")),
    token: v.string(),
  },
  handler: async (ctx, args) => {
    const host = await resolveCustomerByToken(ctx, args.token);
    const [match, participant] = await Promise.all([
      ctx.db.get(args.matchId),
      ctx.db.get(args.participantId),
    ]);
    if (!match || match.hostId !== host._id) {
      throw new Error("Bạn không có quyền duyệt kèo này");
    }
    if (!participant || participant.matchId !== args.matchId || participant.status !== "pending") {
      throw new Error("Yêu cầu tham gia không hợp lệ");
    }
    if (args.status === "approved" && match.approvedCount >= match.maxPlayers) {
      throw new Error("Kèo đã đủ người");
    }

    const now = Date.now();
    const nextApprovedCount = match.approvedCount + (args.status === "approved" ? 1 : 0);
    await ctx.db.patch(participant._id, {
      decidedAt: now,
      decidedBy: host._id,
      status: args.status,
    });
    await ctx.db.patch(match._id, {
      approvedCount: nextApprovedCount,
      pendingCount: Math.max(0, match.pendingCount - 1),
      status: nextApprovedCount >= match.maxPlayers ? "full" : "open",
      updatedAt: now,
    });
    return null;
  },
  returns: v.null(),
});

export const leave = mutation({
  args: {
    matchId: v.id("matches"),
    token: v.string(),
  },
  handler: async (ctx, args) => {
    const customer = await resolveCustomerByToken(ctx, args.token);
    const [match, participant] = await Promise.all([
      ctx.db.get(args.matchId),
      ctx.db
        .query("matchParticipants")
        .withIndex("by_matchId_customerId", (q) => q.eq("matchId", args.matchId).eq("customerId", customer._id))
        .unique(),
    ]);
    if (!match || !participant || participant.status === "cancelled") {
      return null;
    }
    if (match.status === "completed" || match.status === "cancelled") {
      throw new Error("Không thể rời kèo đã kết thúc hoặc đã hủy");
    }

    const now = Date.now();
    await ctx.db.patch(participant._id, { status: "cancelled", decidedAt: now });
    await ctx.db.patch(match._id, {
      approvedCount: Math.max(0, match.approvedCount - (participant.status === "approved" ? 1 : 0)),
      pendingCount: Math.max(0, match.pendingCount - (participant.status === "pending" ? 1 : 0)),
      status: match.status === "full" ? "open" : match.status,
      updatedAt: now,
    });
    return null;
  },
  returns: v.null(),
});

export const listAdminWithOffset = query({
  args: {
    limit: v.optional(v.number()),
    offset: v.optional(v.number()),
    status: v.optional(matchStatus),
    district: v.optional(v.string()),
    levelRequired: v.optional(matchLevel),
  },
  handler: async (ctx, args) => {
    const limit = Math.min(args.limit ?? 20, 100);
    const offset = args.offset ?? 0;
    const fetchLimit = Math.min(offset + limit + 50, 1000);
    const status = args.status ?? "open";
    const district = trimOptional(args.district);
    const level = args.levelRequired === "all" ? undefined : args.levelRequired;

    let matches: Doc<"matches">[];
    if (district && level) {
      matches = await ctx.db
        .query("matches")
        .withIndex("by_sport_district_level_status_startTime", (q) =>
          q.eq("sport", "badminton").eq("district", district).eq("levelRequired", level).eq("status", status)
        )
        .take(fetchLimit);
    } else if (district) {
      matches = await ctx.db
        .query("matches")
        .withIndex("by_sport_district_status_startTime", (q) =>
          q.eq("sport", "badminton").eq("district", district).eq("status", status)
        )
        .take(fetchLimit);
    } else if (level) {
      matches = await ctx.db
        .query("matches")
        .withIndex("by_sport_level_status_startTime", (q) =>
          q.eq("sport", "badminton").eq("levelRequired", level).eq("status", status)
        )
        .take(fetchLimit);
    } else {
      matches = await ctx.db
        .query("matches")
        .withIndex("by_sport_status_startTime", (q) => q.eq("sport", "badminton").eq("status", status))
        .take(fetchLimit);
    }

    const page = matches.slice(offset, offset + limit);
    return await Promise.all(page.map(async (match) => {
      const host = await ctx.db.get(match.hostId);
      return {
        ...withAvailableSlots(match),
        hostEmail: host?.email ?? "",
        hostPhone: host?.phone ?? "",
      };
    }));
  },
  returns: v.array(adminMatchItemDoc),
});

export const countAdmin = query({
  args: {
    status: v.optional(matchStatus),
    district: v.optional(v.string()),
    levelRequired: v.optional(matchLevel),
  },
  handler: async (ctx, args) => {
    const status = args.status ?? "open";
    const district = trimOptional(args.district);
    const level = args.levelRequired === "all" ? undefined : args.levelRequired;
    const limit = 5000;

    let matches: Doc<"matches">[];
    if (district && level) {
      matches = await ctx.db
        .query("matches")
        .withIndex("by_sport_district_level_status_startTime", (q) =>
          q.eq("sport", "badminton").eq("district", district).eq("levelRequired", level).eq("status", status)
        )
        .take(limit + 1);
    } else if (district) {
      matches = await ctx.db
        .query("matches")
        .withIndex("by_sport_district_status_startTime", (q) =>
          q.eq("sport", "badminton").eq("district", district).eq("status", status)
        )
        .take(limit + 1);
    } else if (level) {
      matches = await ctx.db
        .query("matches")
        .withIndex("by_sport_level_status_startTime", (q) =>
          q.eq("sport", "badminton").eq("levelRequired", level).eq("status", status)
        )
        .take(limit + 1);
    } else {
      matches = await ctx.db
        .query("matches")
        .withIndex("by_sport_status_startTime", (q) => q.eq("sport", "badminton").eq("status", status))
        .take(limit + 1);
    }

    return { count: Math.min(matches.length, limit), hasMore: matches.length > limit };
  },
  returns: v.object({ count: v.number(), hasMore: v.boolean() }),
});

export const updateStatus = mutation({
  args: {
    id: v.id("matches"),
    status: matchStatus,
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { status: args.status, updatedAt: Date.now() });
    return null;
  },
  returns: v.null(),
});

export const remove = mutation({
  args: { id: v.id("matches") },
  handler: async (ctx, args) => {
    const participants = await ctx.db
      .query("matchParticipants")
      .withIndex("by_matchId_joinedAt", (q) => q.eq("matchId", args.id))
      .take(500);
    await Promise.all(participants.map((participant) => ctx.db.delete(participant._id)));
    await ctx.db.delete(args.id);
    return null;
  },
  returns: v.null(),
});

export const adjustReliabilityScore = mutation({
  args: {
    customerId: v.id("customers"),
    reliabilityScore: v.number(),
  },
  handler: async (ctx, args) => {
    const score = Math.max(0, Math.min(100, Math.round(args.reliabilityScore)));
    const existing = await ctx.db
      .query("playerProfiles")
      .withIndex("by_customerId", (q) => q.eq("customerId", args.customerId))
      .unique();
    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, { reliabilityScore: score, updatedAt: now });
      return null;
    }
    await ctx.db.insert("playerProfiles", {
      customerId: args.customerId,
      reliabilityScore: score,
      matchesJoined: 0,
      noShowCount: 0,
      createdAt: now,
      updatedAt: now,
    });
    return null;
  },
  returns: v.null(),
});

export const createAdmin = mutation({
  args: {
    hostId: v.id("customers"),
    title: v.string(),
    district: v.string(),
    locationName: v.string(),
    address: v.optional(v.string()),
    provinceCode: v.optional(v.string()),
    provinceName: v.optional(v.string()),
    districtCode: v.optional(v.string()),
    districtName: v.optional(v.string()),
    wardCode: v.optional(v.string()),
    wardName: v.optional(v.string()),
    addressDetail: v.optional(v.string()),
    latitude: v.optional(v.number()),
    longitude: v.optional(v.number()),
    startTime: v.number(),
    endTime: v.number(),
    maxPlayers: v.number(),
    pricePerPlayer: v.number(),
    levelRequired: matchLevel,
    status: v.optional(matchStatus),
  },
  handler: async (ctx, args) => {
    const customer = await ctx.db.get(args.hostId);
    if (!customer) {
      throw new Error("Không tìm thấy khách hàng làm chủ thớt");
    }
    await ensurePlayerProfile(ctx, customer._id);

    const title = args.title.trim();
    const locationName = args.locationName.trim();
    const district = (args.districtName || args.provinceName || args.district).trim();
    if (!title || !locationName || !district) {
      throw new Error("Vui lòng nhập đủ tiêu đề, sân và khu vực (Quận/Huyện hoặc Tỉnh/Thành)");
    }
    if (args.maxPlayers < 1 || args.maxPlayers > 20) {
      throw new Error("Số người cần tuyển phải từ 1 đến 20");
    }
    if (args.endTime <= args.startTime) {
      throw new Error("Giờ kết thúc phải sau giờ bắt đầu");
    }
    if (args.pricePerPlayer < 0) {
      throw new Error("Chi phí không hợp lệ");
    }

    const now = Date.now();

    return await ctx.db.insert("matches", {
      sport: "badminton",
      hostId: customer._id,
      hostName: customer.name,
      title,
      locationName,
      address: trimOptional(args.address),
      district,
      provinceCode: trimOptional(args.provinceCode),
      provinceName: trimOptional(args.provinceName),
      districtCode: trimOptional(args.districtCode),
      districtName: trimOptional(args.districtName),
      wardCode: trimOptional(args.wardCode),
      wardName: trimOptional(args.wardName),
      addressDetail: trimOptional(args.addressDetail),
      latitude: args.latitude,
      longitude: args.longitude,
      startTime: args.startTime,
      endTime: args.endTime,
      maxPlayers: Math.round(args.maxPlayers),
      approvedCount: 0,
      pendingCount: 0,
      pricePerPlayer: Math.round(args.pricePerPlayer),
      levelRequired: args.levelRequired,
      status: args.status ?? "open",
      searchText: buildSearchText({ district, locationName, title }),
      createdAt: now,
      updatedAt: now,
    });
  },
  returns: v.id("matches"),
});

export const updateAdmin = mutation({
  args: {
    id: v.id("matches"),
    hostId: v.id("customers"),
    title: v.string(),
    district: v.string(),
    locationName: v.string(),
    address: v.optional(v.string()),
    provinceCode: v.optional(v.string()),
    provinceName: v.optional(v.string()),
    districtCode: v.optional(v.string()),
    districtName: v.optional(v.string()),
    wardCode: v.optional(v.string()),
    wardName: v.optional(v.string()),
    addressDetail: v.optional(v.string()),
    latitude: v.optional(v.number()),
    longitude: v.optional(v.number()),
    startTime: v.number(),
    endTime: v.number(),
    maxPlayers: v.number(),
    pricePerPlayer: v.number(),
    levelRequired: matchLevel,
    status: matchStatus,
  },
  handler: async (ctx, args) => {
    const match = await ctx.db.get(args.id);
    if (!match) {
      throw new Error("Không tìm thấy kèo đấu");
    }
    const customer = await ctx.db.get(args.hostId);
    if (!customer) {
      throw new Error("Không tìm thấy khách hàng làm chủ thớt");
    }
    await ensurePlayerProfile(ctx, customer._id);

    const title = args.title.trim();
    const locationName = args.locationName.trim();
    const district = (args.districtName || args.provinceName || args.district).trim();
    if (!title || !locationName || !district) {
      throw new Error("Vui lòng nhập đủ tiêu đề, sân và khu vực (Quận/Huyện hoặc Tỉnh/Thành)");
    }
    if (args.maxPlayers < 1 || args.maxPlayers > 20) {
      throw new Error("Số người cần tuyển phải từ 1 đến 20");
    }
    if (args.endTime <= args.startTime) {
      throw new Error("Giờ kết thúc phải sau giờ bắt đầu");
    }
    if (args.pricePerPlayer < 0) {
      throw new Error("Chi phí không hợp lệ");
    }

    const now = Date.now();
    await ctx.db.patch(args.id, {
      hostId: customer._id,
      hostName: customer.name,
      title,
      locationName,
      address: trimOptional(args.address),
      district,
      provinceCode: trimOptional(args.provinceCode),
      provinceName: trimOptional(args.provinceName),
      districtCode: trimOptional(args.districtCode),
      districtName: trimOptional(args.districtName),
      wardCode: trimOptional(args.wardCode),
      wardName: trimOptional(args.wardName),
      addressDetail: trimOptional(args.addressDetail),
      latitude: args.latitude,
      longitude: args.longitude,
      startTime: args.startTime,
      endTime: args.endTime,
      maxPlayers: Math.round(args.maxPlayers),
      pricePerPlayer: Math.round(args.pricePerPlayer),
      levelRequired: args.levelRequired,
      status: args.status,
      searchText: buildSearchText({ district, locationName, title }),
      updatedAt: now,
    });
    return null;
  },
  returns: v.null(),
});

export const getById = query({
  args: { id: v.id("matches") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});
