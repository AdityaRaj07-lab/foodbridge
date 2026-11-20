/**
 * Centralized privacy serializer for FoodListing and DonationRequest models.
 * Section 6.6 Privacy Rules:
 * - Public and unaccepted recipient views show only approximate location:
 *   area name + coordinates rounded to 2 decimal places (~1 km).
 *   Exact address line and donor contact phone are redacted.
 * - Exact address line and contact phone are visible ONLY to:
 *   1) The donor organisation that owns the listing.
 *   2) Admin users.
 *   3) Recipient organisations that have a request on this listing in
 *      ACCEPTED, PICKUP_SCHEDULED, COLLECTED, or DELIVERED status.
 */

export const serializeListing = (listing, viewingUser = null) => {
  if (!listing) return null;

  const isOwner = viewingUser && viewingUser.organisationId === listing.donorOrgId;
  const isAdmin = viewingUser && viewingUser.role === 'ADMIN';

  // Check if viewing user is a recipient with an accepted or subsequent status request
  const hasAcceptedRequest =
    viewingUser?.organisationId &&
    listing.requests?.some((req) => {
      return (
        req.recipientOrgId === viewingUser.organisationId &&
        ['ACCEPTED', 'PICKUP_SCHEDULED', 'COLLECTED', 'DELIVERED'].includes(req.status)
      );
    });

  const canSeeExactDetails = isOwner || isAdmin || hasAcceptedRequest;

  const serialized = {
    ...listing,
    // Convert Prisma Decimal objects to numbers for clean JSON output
    quantityTotal: Number(listing.quantityTotal),
    latitude: canSeeExactDetails ? listing.latitude : Number(listing.latitude.toFixed(2)),
    longitude: canSeeExactDetails ? listing.longitude : Number(listing.longitude.toFixed(2)),
    pickupAddressLine: canSeeExactDetails ? listing.pickupAddressLine : null,
    isApproximateLocation: !canSeeExactDetails,
  };

  // If donor organisation is included, sanitize its contact info
  if (serialized.donorOrg) {
    serialized.donorOrg = {
      id: serialized.donorOrg.id,
      name: serialized.donorOrg.name,
      type: serialized.donorOrg.type,
      area: serialized.donorOrg.area,
      city: serialized.donorOrg.city,
      verificationStatus: serialized.donorOrg.verificationStatus,
      contactPhone: canSeeExactDetails ? serialized.donorOrg.contactPhone : null,
      addressLine: canSeeExactDetails ? serialized.donorOrg.addressLine : null,
    };
  }

  return serialized;
};

export const serializeListings = (listings, viewingUser = null) => {
  return listings.map((l) => serializeListing(l, viewingUser));
};

export const serializeRequest = (request, viewingUser = null) => {
  if (!request) return null;

  const isDonorParty = viewingUser && viewingUser.organisationId === request.listing?.donorOrgId;
  const isRecipientParty = viewingUser && viewingUser.organisationId === request.recipientOrgId;
  const isAdmin = viewingUser && viewingUser.role === 'ADMIN';

  const canSeeExactDetails =
    isAdmin ||
    ((isDonorParty || isRecipientParty) &&
      ['ACCEPTED', 'PICKUP_SCHEDULED', 'COLLECTED', 'DELIVERED'].includes(request.status));

  const serialized = {
    ...request,
    quantity: Number(request.quantity),
  };

  if (serialized.listing) {
    serialized.listing = serializeListing(serialized.listing, viewingUser);
  }

  if (serialized.collection?.quantityReceived !== undefined && serialized.collection?.quantityReceived !== null) {
    serialized.collection = {
      ...serialized.collection,
      quantityReceived: Number(serialized.collection.quantityReceived),
    };
  }

  // If recipient organisation is included, sanitize contact details according to status
  if (serialized.recipientOrg) {
    serialized.recipientOrg = {
      id: serialized.recipientOrg.id,
      name: serialized.recipientOrg.name,
      type: serialized.recipientOrg.type,
      area: serialized.recipientOrg.area,
      city: serialized.recipientOrg.city,
      verificationStatus: serialized.recipientOrg.verificationStatus,
      contactPhone: canSeeExactDetails ? serialized.recipientOrg.contactPhone : null,
      addressLine: canSeeExactDetails ? serialized.recipientOrg.addressLine : null,
    };
  }

  return serialized;
};

export const serializeRequests = (requests, viewingUser = null) => {
  return requests.map((r) => serializeRequest(r, viewingUser));
};
