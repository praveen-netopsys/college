"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPagination = getPagination;
exports.paginatedResponse = paginatedResponse;
function getPagination(query) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;
    const search = typeof query.search === 'string' ? query.search.trim() : '';
    return { page, limit, skip, search };
}
function paginatedResponse(items, total, page, limit) {
    return {
        items,
        meta: {
            total,
            page,
            limit,
            totalPages: Math.max(1, Math.ceil(total / limit)),
        },
    };
}
//# sourceMappingURL=pagination.js.map