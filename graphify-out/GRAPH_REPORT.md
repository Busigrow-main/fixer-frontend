# Graph Report - fixer-frontend  (2026-12-18)

## Corpus Check
- 250 files · ~164,844 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 5, .css 4, .log 1)

## Summary
- 1321 nodes · 3300 edges · 70 communities (62 shown, 8 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e79bd203`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- admin-schedule.ts
- ShopNavbar.tsx
- lucide-react
- ApplianceDetail.tsx
- SparePartsPage.tsx
- AdminOrderDetail.tsx
- SparePartsEnquiryForm.tsx
- LoginPageClient.tsx
- BookingForm.tsx
- useBooking
- settlements/[id]/page.tsx
- package.json
- react
- next
- ShopMaintenanceGate.tsx
- compilerOptions
- components.json
- steps
- parts/page.tsx
- Navbar
- components/SearchBar.tsx
- dependencies
- HeroOffersCarousel.tsx
- ShopDock.tsx
- SparePartDetail.tsx
- ACFilterDrawer.tsx
- app/page.tsx
- app/orders/page.tsx
- ACFilterSidebar.tsx
- ACDetailDesktop.tsx
- ACDetailMobile.tsx
- admin/page.tsx
- cn
- AdminOrdersList.tsx
- offers/page.tsx
- my-bookings/page.tsx
- OrderDetailsClient.tsx
- part-requests/page.tsx
- ACDetailAccordion.tsx
- ACProductOverview.tsx
- app/layout.tsx
- ShopSearchDialog.tsx
- ShopPartHelpForm.tsx
- appliance-mappings/page.tsx
- bookings/page.tsx
- services.ts
- scripts
- bookings/[id]/page.tsx
- LeadFormModal.tsx
- TechnicianAuthContext.tsx
- ComingSoonPage.tsx
- cloudinary.ts
- InstallationAddon.tsx
- postcss.config.mjs
- quality-checks.sh
- api-client.ts
- ACSpecsTable.tsx
- technician-api.ts
- config.ts
- technician.ts
- job-sheet-defaults.ts
- vitest
- MobileBottomNav.tsx
- admin-booking-status.ts
- AddPartModal.tsx
- technician/login/page.tsx

## God Nodes (most connected - your core abstractions)
1. `react` - 114 edges
2. `next` - 102 edges
3. `useAuth()` - 93 edges
4. `lucide-react` - 53 edges
5. `apiFetch()` - 38 edges
6. `API_URL` - 35 edges
7. `useBooking()` - 27 edges
8. `Navbar()` - 26 edges
9. `AdminSettlementDetailPage()` - 24 edges
10. `ShopNavbar()` - 24 edges

## Surprising Connections (you probably didn't know these)
- `AdminOpsPage()` --calls--> `useAuth()`  [EXTRACTED]
  app/admin/ops/page.tsx → app/context/AuthContext.tsx
- `BookingContextType` --references--> `PendingBookingDraft`  [EXTRACTED]
  app/context/BookingContext.tsx → app/lib/pending-booking.ts
- `AdminShopSettingsPage()` --calls--> `useAuth()`  [EXTRACTED]
  app/admin/shop-settings/page.tsx → app/context/AuthContext.tsx
- `BookingDetailPage()` --calls--> `AddPartModal()`  [EXTRACTED]
  app/admin/bookings/[id]/page.tsx → app/admin/bookings/AddPartModal.tsx
- `BookingDetailPage()` --calls--> `ManageVisitsModal()`  [EXTRACTED]
  app/admin/bookings/[id]/page.tsx → app/admin/bookings/ManageVisitsModal.tsx

## Import Cycles
- None detected.

## Communities (70 total, 8 thin omitted)

### Community 0 - "admin-schedule.ts"
Cohesion: 0.11
Nodes (39): describeCheck(), errorMessage(), Props, SlotCheckData, StaffSlotBooking, StaffSlotModal(), Tech, AdminSchedulePage() (+31 more)

### Community 1 - "ShopNavbar.tsx"
Cohesion: 0.07
Nodes (46): RelatedParts(), mergePages(), ShopAllProductsPage(), presentation, ShopApplianceCategories(), mobileTrust, ShopAppliancePromo(), ShopCategorySwitch() (+38 more)

### Community 2 - "lucide-react"
Cohesion: 0.06
Nodes (55): actionTitle(), DraftDialog(), ACDescriptionSections(), ACDescriptionSectionsProps, SectionHeading(), ServiceCard(), ACDetailStickyBarProps, ACMobileImageGalleryProps (+47 more)

### Community 3 - "ApplianceDetail.tsx"
Cohesion: 0.13
Nodes (26): sanitizeProductHtml(), Accordion(), Appliance, ApplianceDetail(), formatSpecValue(), humanizeKey(), inr(), InstallOption (+18 more)

### Community 4 - "SparePartsPage.tsx"
Cohesion: 0.06
Nodes (42): ApplianceShopPage(), CATEGORIES, CATEGORY_API_TYPE, FilterOptions(), Filters, SortKey, SORTS, Category (+34 more)

### Community 5 - "AdminOrderDetail.tsx"
Cohesion: 0.13
Nodes (27): AdminApplianceOrderDetailPage(), AdminOrderDetail(), storedSupplyType(), AdminSparePartOrderDetailPage(), openPartBill(), amountInWords(), convertWhole(), threeDigits() (+19 more)

### Community 6 - "SparePartsEnquiryForm.tsx"
Cohesion: 0.12
Nodes (24): ACTechnicalDescription(), ACTechnicalDescriptionProps, hasTechnicalDescription(), LegacySpecsTables(), SectionHeading(), SpecsTable(), TechnicalSection(), TechnicalSectionProps (+16 more)

### Community 7 - "LoginPageClient.tsx"
Cohesion: 0.17
Nodes (22): GoogleSignInButton(), Props, PendingBookingConfirmDialog(), Props, isValidPhone(), normalizePhone(), BOOKING_FLOW_SOURCE, clearPendingBookingDraft() (+14 more)

### Community 8 - "BookingForm.tsx"
Cohesion: 0.15
Nodes (20): BookingForm(), BookingFormProps, Choice(), fromISO(), getServiceNow(), iconFor(), IconInput(), isSlotAvailable() (+12 more)

### Community 9 - "useBooking"
Cohesion: 0.18
Nodes (12): AppliancesSection(), Hero(), TRUST_ITEMS, HeroOffersCarousel(), BookingContext, BookingContextType, CreatePartInquiryInput, PartInquiry (+4 more)

### Community 10 - "settlements/[id]/page.tsx"
Cohesion: 0.07
Nodes (75): AdminPerformanceDetailPage(), idText(), AdminPerformancePage(), emptyPage, Filters, SummaryRow(), ErrorState(), formatAmount() (+67 more)

### Community 11 - "package.json"
Cohesion: 0.10
Nodes (26): eslintConfig, devDependencies, eslint@^9, eslint-config-next@16.4.3, prettier@3.10.1, tailwindcss@^4, @tailwindcss/postcss@^4, @types/js-cookie@^3.0.6 (+18 more)

### Community 12 - "react"
Cohesion: 0.07
Nodes (32): AdminFeedbackPage(), AdminFeedbackView, AdminUser, FeedbackEntry, FollowUp, STATUSES, AdminLayout(), NAV_ITEMS (+24 more)

### Community 13 - "next"
Cohesion: 0.12
Nodes (16): Cart, CheckoutPage(), Contact, Field(), money(), Quote, Row(), CartLink() (+8 more)

### Community 14 - "ShopMaintenanceGate.tsx"
Cohesion: 0.24
Nodes (8): CartLayout(), CheckoutLayout(), ShopMaintenanceGate(), ShopMaintenanceScreen(), getShopStatus(), ShopStatus, OrdersLayout(), ShopLayout()

### Community 15 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 16 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 17 - "steps"
Cohesion: 0.08
Nodes (25): env, name, runs-on, steps, timeout-minutes, concurrency, cancel-in-progress, group (+17 more)

### Community 18 - "parts/page.tsx"
Cohesion: 0.23
Nodes (17): useTechnicianAuth(), createIdempotencyKey(), TechnicianJobDetailPage(), filters, TechnicianJobsPage(), TechnicianDashboard(), availableToResolve(), partOf() (+9 more)

### Community 19 - "Navbar"
Cohesion: 0.13
Nodes (22): FixxerLogo(), FixxerLogoProps, EXPLORE_LINKS, Footer(), LEGAL_LINKS, NAV_LINKS, Navbar(), InsurancePage() (+14 more)

### Community 20 - "components/SearchBar.tsx"
Cohesion: 0.16
Nodes (9): IndiaMartHero(), SearchBar(), SearchBarProps, SearchSuggestion, SuggestionGroups, ApplianceTypeCategory, fetchSuggestions(), SparePart (+1 more)

### Community 21 - "dependencies"
Cohesion: 0.12
Nodes (16): dependencies, clsx@^2.1.1, js-cookie@^3.0.5, lucide-react@^0.544.0, motion@^14.6.0, next@16.4.3, react@19.2.4, react-dom@19.2.4 (+8 more)

### Community 22 - "HeroOffersCarousel.tsx"
Cohesion: 0.33
Nodes (5): CAROUSEL_IMAGES, ApiOffer, getHomeOffers(), getShopOffers(), isSafeOfferHref()

### Community 23 - "ShopDock.tsx"
Cohesion: 0.27
Nodes (11): DockButton(), DockItem, ShopDock(), ShopDockProps, Separator(), Tooltip(), TooltipContent(), TooltipProvider() (+3 more)

### Community 24 - "SparePartDetail.tsx"
Cohesion: 0.12
Nodes (21): CompatibilityChecker(), ModelsSheet(), Props, ImageGallery(), Props, inr(), ProductSummary(), Props (+13 more)

### Community 25 - "ACFilterDrawer.tsx"
Cohesion: 0.23
Nodes (12): ACFilterDrawer(), CAPACITY_OPTIONS, ChoiceButton(), DEFAULT_FILTERS, FilterSection(), FilterState, getActiveFilterCount(), getFiltersFromParams() (+4 more)

### Community 26 - "app/page.tsx"
Cohesion: 0.17
Nodes (13): DifferenceSection(), POINTS, FloatingCallButton(), HomeShopSection(), InsuranceBanner(), PROMPTS, SERVICE_ORDER, ServicePickerSection() (+5 more)

### Community 27 - "app/orders/page.tsx"
Cohesion: 0.24
Nodes (11): date(), Filter, hasInstallation(), money(), Order, OrderItem, OrdersPage(), orderSteps (+3 more)

### Community 28 - "ACFilterSidebar.tsx"
Cohesion: 0.25
Nodes (10): ACFilterSidebar(), CAPACITY_OPTIONS, ChoiceButton(), DEFAULT_FILTERS, FilterSection(), FilterState, getFiltersFromParams(), PriceInput() (+2 more)

### Community 29 - "ACDetailDesktop.tsx"
Cohesion: 0.33
Nodes (9): ACDetailDesktop(), ACDetailDesktopProps, ACProduct, DecisionCard(), formatAcType(), formatSpecificationKey(), SectionHeading(), ServiceCard() (+1 more)

### Community 30 - "ACDetailMobile.tsx"
Cohesion: 0.33
Nodes (9): ACDetailMobile(), ACDetailMobileProps, ACProduct, formatAcType(), formatSpecificationKey(), InfoTile(), Reason(), SectionHeading() (+1 more)

### Community 31 - "admin/page.tsx"
Cohesion: 0.11
Nodes (25): AdminDashboardPage(), badgeClass(), BookingSearchResult, count(), DashboardStats, DATE_PRESETS, DaySchedule, FollowUp (+17 more)

### Community 32 - "cn"
Cohesion: 0.25
Nodes (6): Badge(), badgeVariants, class-variance-authority@^0.7.1, cn@^0.5.0, class-variance-authority, cn

### Community 33 - "AdminOrdersList.tsx"
Cohesion: 0.39
Nodes (5): AdminApplianceOrdersPage(), AdminOrdersList(), OrderType, STATUSES, AdminSparePartOrdersPage()

### Community 34 - "offers/page.tsx"
Cohesion: 0.36
Nodes (7): AdminOffersPage(), campaignStatus(), dateTimeInput(), EMPTY_FORM, Field(), Offer, OfferForm

### Community 35 - "my-bookings/page.tsx"
Cohesion: 0.16
Nodes (24): buildCustomerPricingSummary(), CUSTOMER_STATUS_STEPS, CustomerPricingSummary, CustomerStatusTone, CustomerStatusView, formatInr(), formatScheduleLabel(), formatVisitSlot() (+16 more)

### Community 36 - "OrderDetailsClient.tsx"
Cohesion: 0.17
Nodes (14): Cart, CartItem, CartPage(), Coupon, InstallOption, money(), Quote, date() (+6 more)

### Community 37 - "part-requests/page.tsx"
Cohesion: 0.28
Nodes (13): Action, AdminPartRequestsPage(), bookingLabel(), dateLabel(), partName(), refId(), technicianLabel(), approveAdminPartRequest() (+5 more)

### Community 38 - "ACDetailAccordion.tsx"
Cohesion: 0.43
Nodes (7): AccordionItem(), AccordionItemProps, ACDetailAccordion(), ACDetailAccordionProps, formatValue(), humanise(), ServiceRow()

### Community 39 - "ACProductOverview.tsx"
Cohesion: 0.43
Nodes (7): ACProductOverview(), ACProductOverviewProps, Benefit(), formatCurrency(), formatText(), Highlight(), toNumber()

### Community 40 - "app/layout.tsx"
Cohesion: 0.17
Nodes (12): BookingModal(), DESKTOP_POINTS, GoogleAuthProvider(), AuthProvider(), BookingProvider(), inter, metadata, newsreader (+4 more)

### Community 41 - "ShopSearchDialog.tsx"
Cohesion: 0.25
Nodes (6): itemClass, PageItem, PAGES, ShopSearchDialogProps, cmdk@^1.1.1, cmdk

### Community 42 - "ShopPartHelpForm.tsx"
Cohesion: 0.36
Nodes (7): InfoStrip(), ReviewRow(), ShopPartHelpForm(), SparePartOption, Step, STEP_LABELS, StepHeading()

### Community 43 - "appliance-mappings/page.tsx"
Cohesion: 0.13
Nodes (34): AdminApplianceMappingsContent(), AdminApplianceMappingsPage(), ApplianceTimeline(), displayDate(), EMPTY_PAGE, errorMessage(), CustomerBookingTimelineDetails(), dateLabel() (+26 more)

### Community 44 - "bookings/page.tsx"
Cohesion: 0.20
Nodes (21): EMPTY_TECHNICIANS, EMPTY_VISIT, formatVisitDate(), formatVisitTime(), ManageVisitsModal(), TechOption, VisitRecord, AdminBookingsPage() (+13 more)

### Community 45 - "services.ts"
Cohesion: 0.16
Nodes (9): APPLIANCE_CATEGORY_IMAGES, ApplianceCategory, ApplianceCategoryCardProps, SHOP_PATHS, TRUST_POINTS, AC_SERVICE_IMAGE, Service, SERVICE_IMAGES (+1 more)

### Community 46 - "scripts"
Cohesion: 0.20
Nodes (10): scripts, build, dev, lint, lint:check, prepare, start, test (+2 more)

### Community 47 - "bookings/[id]/page.tsx"
Cohesion: 0.23
Nodes (17): BookingDetailPage(), openJobSheet(), openRetailInvoice(), aggregatedServiceGst(), FIXXER_AC_SERVICE_SAC, FIXXER_SERVICE_GST_PERCENT, FIXXER_SERVICE_SAC, fixxerServiceSac() (+9 more)

### Community 49 - "LeadFormModal.tsx"
Cohesion: 0.32
Nodes (6): LeadForm(), LeadFormProps, LeadFormType, LeadFormModal(), LeadFormModalProps, LeadFormType

### Community 50 - "TechnicianAuthContext.tsx"
Cohesion: 0.19
Nodes (11): clearStoredSession(), TechnicianAuthContext, TechnicianAuthProvider(), TechnicianAuthValue, TechnicianRequest, TechnicianLayout(), links, PortalFrame() (+3 more)

### Community 52 - "cloudinary.ts"
Cohesion: 0.83
Nodes (3): optimizeCloudinaryUrl(), optimizeGalleryImages(), pickProductGalleryImages()

### Community 56 - "quality-checks.sh"
Cohesion: 0.53
Nodes (8): changed(), check_commits(), check_format(), check_secrets(), check_tests_hint(), fail(), quality-checks.sh script, warn()

### Community 57 - "api-client.ts"
Cohesion: 0.23
Nodes (10): API_BASE_URL, normalizeApiBaseUrl(), ApiError, ApiRequestOptions, ApiRoute, buildApiUrl(), getErrorMessage(), isRawBody() (+2 more)

### Community 60 - "ACSpecsTable.tsx"
Cohesion: 0.48
Nodes (6): ACSpecsTable(), ACSpecsTableProps, formatValue(), humanise(), normalise(), SpecRow

### Community 61 - "technician-api.ts"
Cohesion: 0.26
Nodes (9): query(), technicianApi(), TechnicianRequest, fields, labels, TechnicianJobSheetPage(), TechnicianTransactionsPage(), PartInventoryTransaction (+1 more)

### Community 62 - "config.ts"
Cohesion: 0.12
Nodes (16): AdminOpsPage(), emptyThresholds, OverdueRow, REASONS, Thresholds, AdminShopSettingsPage(), ShopSettings, docStatusBadgeClass() (+8 more)

### Community 63 - "technician.ts"
Cohesion: 0.17
Nodes (11): AddTechnicianPartRequest, InventoryPart, ReturnInventoryPartRequest, TechnicianAddress, TechnicianCustomer, TechnicianInvoice, TechnicianJobSheetSaveRequest, TechnicianOtpResponse (+3 more)

### Community 64 - "job-sheet-defaults.ts"
Cohesion: 0.36
Nodes (8): addMonths(), blank(), buildJobSheetDefaults(), formatDate(), isGeneratedWarrantyDesc(), JobSheetPart, partLabel(), VISIT_CATEGORY

### Community 65 - "vitest"
Cohesion: 0.29
Nodes (4): ADMIN_LIST_STATUS_ACTIONS, ADMIN_LIST_STATUS_FILTERS, TECHNICIAN_JOB_LIFECYCLE, vitest

### Community 66 - "MobileBottomNav.tsx"
Cohesion: 0.53
Nodes (5): LINK_TABS, LinkTab(), MobileBottomNav(), MobileBottomNavProps, TabCell()

### Community 67 - "admin-booking-status.ts"
Cohesion: 0.50
Nodes (3): STATUS_TRANSITIONS, STATUSES, statusOptions()

### Community 68 - "AddPartModal.tsx"
Cohesion: 0.83
Nodes (3): AddPartModal(), catalogRupees(), formatRupees()

## Knowledge Gaps
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `admin-schedule.ts`, `ShopNavbar.tsx`, `lucide-react`, `ApplianceDetail.tsx`, `SparePartsPage.tsx`, `AdminOrderDetail.tsx`, `SparePartsEnquiryForm.tsx`, `LoginPageClient.tsx`, `BookingForm.tsx`, `useBooking`, `settlements/[id]/page.tsx`, `package.json`, `next`, `ShopMaintenanceGate.tsx`, `parts/page.tsx`, `Navbar`, `components/SearchBar.tsx`, `dependencies`, `HeroOffersCarousel.tsx`, `ShopDock.tsx`, `SparePartDetail.tsx`, `ACFilterDrawer.tsx`, `app/page.tsx`, `app/orders/page.tsx`, `ACFilterSidebar.tsx`, `admin/page.tsx`, `cn`, `AdminOrdersList.tsx`, `offers/page.tsx`, `my-bookings/page.tsx`, `OrderDetailsClient.tsx`, `part-requests/page.tsx`, `ACDetailAccordion.tsx`, `app/layout.tsx`, `ShopSearchDialog.tsx`, `ShopPartHelpForm.tsx`, `appliance-mappings/page.tsx`, `bookings/page.tsx`, `bookings/[id]/page.tsx`, `LeadFormModal.tsx`, `TechnicianAuthContext.tsx`, `technician-api.ts`, `config.ts`, `MobileBottomNav.tsx`, `AddPartModal.tsx`, `technician/login/page.tsx`?**
  _High betweenness centrality (0.281) - this node is a cross-community bridge._
- **Should `admin-schedule.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10741971207087486 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `admin-schedule.ts`, `ShopNavbar.tsx`, `lucide-react`, `ApplianceDetail.tsx`, `SparePartsPage.tsx`, `AdminOrderDetail.tsx`, `SparePartsEnquiryForm.tsx`, `LoginPageClient.tsx`, `BookingForm.tsx`, `useBooking`, `settlements/[id]/page.tsx`, `package.json`, `react`, `parts/page.tsx`, `Navbar`, `components/SearchBar.tsx`, `dependencies`, `HeroOffersCarousel.tsx`, `ShopDock.tsx`, `SparePartDetail.tsx`, `ACFilterDrawer.tsx`, `app/page.tsx`, `app/orders/page.tsx`, `ACFilterSidebar.tsx`, `ACDetailDesktop.tsx`, `ACDetailMobile.tsx`, `admin/page.tsx`, `AdminOrdersList.tsx`, `my-bookings/page.tsx`, `OrderDetailsClient.tsx`, `part-requests/page.tsx`, `app/layout.tsx`, `ShopSearchDialog.tsx`, `ShopPartHelpForm.tsx`, `appliance-mappings/page.tsx`, `bookings/page.tsx`, `services.ts`, `bookings/[id]/page.tsx`, `TechnicianAuthContext.tsx`, `technician-api.ts`, `config.ts`, `MobileBottomNav.tsx`, `technician/login/page.tsx`?**
  _High betweenness centrality (0.229) - this node is a cross-community bridge._
- **Should `ShopNavbar.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.0670122176971492 - nodes in this community are weakly interconnected._
- **Why does `useAuth()` connect `react` to `admin-schedule.ts`, `ShopNavbar.tsx`, `ApplianceDetail.tsx`, `AdminOrderDetail.tsx`, `SparePartsEnquiryForm.tsx`, `LoginPageClient.tsx`, `BookingForm.tsx`, `settlements/[id]/page.tsx`, `next`, `ShopMaintenanceGate.tsx`, `Navbar`, `SparePartDetail.tsx`, `app/orders/page.tsx`, `admin/page.tsx`, `AdminOrdersList.tsx`, `offers/page.tsx`, `my-bookings/page.tsx`, `OrderDetailsClient.tsx`, `part-requests/page.tsx`, `ShopPartHelpForm.tsx`, `appliance-mappings/page.tsx`, `bookings/page.tsx`, `bookings/[id]/page.tsx`, `LeadFormModal.tsx`, `config.ts`?**
  _High betweenness centrality (0.117) - this node is a cross-community bridge._
- **Should `lucide-react` be split into smaller, more focused modules?**
  _Cohesion score 0.058018018018018015 - nodes in this community are weakly interconnected._
- **Should `ApplianceDetail.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.13068181818181818 - nodes in this community are weakly interconnected._