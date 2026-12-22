# Graph Report - fixer-frontend-erp  (2026-12-22)

## Corpus Check
- 262 files · ~181,023 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 6, .css 4, .log 1)

## Summary
- 1481 nodes · 4089 edges · 75 communities (68 shown, 7 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f66f0597`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- admin-schedule.ts
- ShopDesktopHome.tsx
- lucide-react
- ApplianceDetail.tsx
- SparePartsPage.tsx
- AdminOrderDetail.tsx
- SparePartsEnquiryForm.tsx
- LoginPageClient.tsx
- BookingForm.tsx
- react
- settlements/[id]/page.tsx
- package.json
- useAuth
- ACSortBar.tsx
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
- ShopNavbar.tsx
- ACFilterDrawer.tsx
- next
- app/orders/page.tsx
- ACFilterSidebar.tsx
- ACDetailDesktop.tsx
- ACDetailMobile.tsx
- admin/page.tsx
- cn
- AdminOrdersList.tsx
- offers/page.tsx
- ShopNavbar
- OrderDetailsClient.tsx
- ShopLandingSections.tsx
- ACDetailAccordion.tsx
- ACProductOverview.tsx
- app/layout.tsx
- utils.ts
- my-bookings/page.tsx
- appliance-mappings/page.tsx
- bookings/page.tsx
- services.ts
- scripts
- apiFetch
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
- AuthContext.tsx
- technician.ts
- checkout/page.tsx
- gst.ts
- schedule/page.tsx
- bookings/[id]/page.tsx
- feedback/page.tsx
- job-sheet-defaults.ts
- admin/layout.tsx
- ops/page.tsx
- ShopSearchDialog.tsx
- vitest
- amountInWords

## God Nodes (most connected - your core abstractions)
1. `react` - 124 edges
2. `useAuth()` - 114 edges
3. `next` - 109 edges
4. `lucide-react` - 53 edges
5. `apiFetch()` - 46 edges
6. `useLoad()` - 36 edges
7. `DataTable()` - 35 edges
8. `API_URL` - 35 edges
9. `useActions()` - 32 edges
10. `Act()` - 31 edges

## Surprising Connections (you probably didn't know these)
- `AdminFeedbackPage()` --calls--> `useAuth()`  [EXTRACTED]
  app/admin/feedback/page.tsx → app/context/AuthContext.tsx
- `AdminOpsPage()` --calls--> `useAuth()`  [EXTRACTED]
  app/admin/ops/page.tsx → app/context/AuthContext.tsx
- `BookingContextType` --references--> `PendingBookingDraft`  [EXTRACTED]
  app/context/BookingContext.tsx → app/lib/pending-booking.ts
- `AdminPartHelpPage()` --calls--> `useAuth()`  [EXTRACTED]
  app/admin/part-help/page.tsx → app/context/AuthContext.tsx
- `AdminShopSettingsPage()` --calls--> `useAuth()`  [EXTRACTED]
  app/admin/shop-settings/page.tsx → app/context/AuthContext.tsx

## Import Cycles
- None detected.

## Communities (75 total, 7 thin omitted)

### Community 0 - "admin-schedule.ts"
Cohesion: 0.16
Nodes (25): ChangePreview, describeCheck(), errorMessage(), Props, SlotCheckData, StaffSlotModal(), Tech, addMinutesIso() (+17 more)

### Community 1 - "ShopDesktopHome.tsx"
Cohesion: 0.15
Nodes (13): presentation, APPLIANCES, brandsOf(), POPULAR_PART_SEARCHES, ProductRail(), PROMISES, SectionHeader(), ShopDesktopHome() (+5 more)

### Community 2 - "lucide-react"
Cohesion: 0.05
Nodes (59): DraftDialog(), ACDescriptionSections(), ACDescriptionSectionsProps, SectionHeading(), ServiceCard(), ACDetailStickyBarProps, ACMobileImageGalleryProps, ACFeatureList() (+51 more)

### Community 3 - "ApplianceDetail.tsx"
Cohesion: 0.06
Nodes (51): sanitizeProductHtml(), Accordion(), Appliance, ApplianceDetail(), formatSpecValue(), humanizeKey(), inr(), InstallOption (+43 more)

### Community 4 - "SparePartsPage.tsx"
Cohesion: 0.07
Nodes (44): ApplianceShopPage(), CATEGORIES, CATEGORY_API_TYPE, FilterOptions(), Filters, SortKey, SORTS, Category (+36 more)

### Community 5 - "AdminOrderDetail.tsx"
Cohesion: 0.14
Nodes (26): AdminApplianceOrderDetailPage(), AdminOrderDetail(), storedSupplyType(), AdminSparePartOrderDetailPage(), DEFAULT_INVOICE_SELLER, DEFAULT_PLACE_OF_SUPPLY, DEFAULT_SUPPLY_TYPE, escapeHtml() (+18 more)

### Community 6 - "SparePartsEnquiryForm.tsx"
Cohesion: 0.12
Nodes (24): ACTechnicalDescription(), ACTechnicalDescriptionProps, hasTechnicalDescription(), LegacySpecsTables(), SectionHeading(), SpecsTable(), TechnicalSection(), TechnicalSectionProps (+16 more)

### Community 7 - "LoginPageClient.tsx"
Cohesion: 0.17
Nodes (22): GoogleSignInButton(), Props, PendingBookingConfirmDialog(), Props, isValidPhone(), normalizePhone(), BOOKING_FLOW_SOURCE, clearPendingBookingDraft() (+14 more)

### Community 8 - "BookingForm.tsx"
Cohesion: 0.11
Nodes (25): BookingForm(), BookingFormProps, Choice(), fromISO(), getServiceNow(), iconFor(), IconInput(), isSlotAvailable() (+17 more)

### Community 9 - "react"
Cohesion: 0.25
Nodes (11): useBooking(), getServiceImage(), dynamic, ServicesPage(), ServicesClient(), ServicesClientProps, BookRepairButton(), LazyMount() (+3 more)

### Community 10 - "settlements/[id]/page.tsx"
Cohesion: 0.06
Nodes (75): AdminPerformanceDetailPage(), idText(), AdminPerformancePage(), emptyPage, Filters, SummaryRow(), ErrorState(), formatAmount() (+67 more)

### Community 11 - "package.json"
Cohesion: 0.10
Nodes (26): eslintConfig, devDependencies, eslint@^9, eslint-config-next@16.4.3, prettier@3.10.1, tailwindcss@^4, @tailwindcss/postcss@^4, @types/js-cookie@^3.0.6 (+18 more)

### Community 12 - "useAuth"
Cohesion: 0.05
Nodes (144): AccountPage(), BookingMoney(), Expense, METHODS, PayForm(), Payment, Receipt, Act() (+136 more)

### Community 13 - "ACSortBar.tsx"
Cohesion: 0.67
Nodes (3): ACSortBar(), getSortIcon(), SORT_OPTIONS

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
Cohesion: 0.32
Nodes (10): TechnicianJobDetailPage(), filters, TechnicianJobsPage(), jobAddress(), jobCustomer(), jobId(), jobService(), TechnicianJobCard() (+2 more)

### Community 19 - "Navbar"
Cohesion: 0.16
Nodes (19): AdminLoginPage(), FixxerLogo(), EXPLORE_LINKS, Footer(), LEGAL_LINKS, LINK_TABS, LinkTab(), MobileBottomNav() (+11 more)

### Community 20 - "components/SearchBar.tsx"
Cohesion: 0.17
Nodes (8): IndiaMartHero(), SearchBar(), SearchBarProps, SearchSuggestion, SuggestionGroups, ApplianceTypeCategory, fetchSuggestions(), SparePart

### Community 21 - "dependencies"
Cohesion: 0.14
Nodes (14): dependencies, cn@^0.5.0, js-cookie@^3.0.5, lucide-react@^0.544.0, motion@^14.6.0, next@16.4.3, radix-ui@^1.8.1, react@19.2.4 (+6 more)

### Community 22 - "HeroOffersCarousel.tsx"
Cohesion: 0.33
Nodes (5): CAROUSEL_IMAGES, ApiOffer, getHomeOffers(), getShopOffers(), isSafeOfferHref()

### Community 23 - "ShopDock.tsx"
Cohesion: 0.30
Nodes (11): DockButton(), DockItem, ShopDock(), ShopDockProps, Separator(), Tooltip(), TooltipContent(), TooltipProvider() (+3 more)

### Community 24 - "ShopNavbar.tsx"
Cohesion: 0.18
Nodes (11): SHOP_PATHS, TRUST_POINTS, mobileTrust, ShopCategorySwitch(), isAppliancesShopRoute(), isShopRoute(), isSparePartsShopRoute(), matchesRoute() (+3 more)

### Community 25 - "ACFilterDrawer.tsx"
Cohesion: 0.23
Nodes (12): ACFilterDrawer(), CAPACITY_OPTIONS, ChoiceButton(), DEFAULT_FILTERS, FilterSection(), FilterState, getActiveFilterCount(), getFiltersFromParams() (+4 more)

### Community 26 - "next"
Cohesion: 0.12
Nodes (14): DifferenceSection(), POINTS, FloatingCallButton(), Hero(), TRUST_ITEMS, HeroOffersCarousel(), HomeShopSection(), InsuranceBanner() (+6 more)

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
Cohesion: 0.50
Nodes (4): Badge(), badgeVariants, class-variance-authority@^0.7.1, class-variance-authority

### Community 33 - "AdminOrdersList.tsx"
Cohesion: 0.39
Nodes (5): AdminApplianceOrdersPage(), AdminOrdersList(), OrderType, STATUSES, AdminSparePartOrdersPage()

### Community 34 - "offers/page.tsx"
Cohesion: 0.36
Nodes (7): AdminOffersPage(), campaignStatus(), dateTimeInput(), EMPTY_FORM, Field(), Offer, OfferForm

### Community 35 - "ShopNavbar"
Cohesion: 0.21
Nodes (12): CartLink(), ShopHero(), ShopHomePage(), DEPARTMENT_LINKS, ShopNavbar(), ShopSearchDialog(), Props, SearchBar() (+4 more)

### Community 36 - "OrderDetailsClient.tsx"
Cohesion: 0.17
Nodes (14): Cart, CartItem, CartPage(), Coupon, InstallOption, money(), Quote, date() (+6 more)

### Community 37 - "ShopLandingSections.tsx"
Cohesion: 0.20
Nodes (16): mergePages(), ShopAllProductsPage(), ShopApplianceCategories(), ShopAppliancePromo(), selectDeals(), ShopDealsSection(), ShopLandingSections(), ApiShopCard (+8 more)

### Community 38 - "ACDetailAccordion.tsx"
Cohesion: 0.43
Nodes (7): AccordionItem(), AccordionItemProps, ACDetailAccordion(), ACDetailAccordionProps, formatValue(), humanise(), ServiceRow()

### Community 39 - "ACProductOverview.tsx"
Cohesion: 0.43
Nodes (7): ACProductOverview(), ACProductOverviewProps, Benefit(), formatCurrency(), formatText(), Highlight(), toNumber()

### Community 40 - "app/layout.tsx"
Cohesion: 0.13
Nodes (17): BookingModal(), DESKTOP_POINTS, GoogleAuthProvider(), AuthProvider(), BookingContext, BookingContextType, BookingProvider(), CreatePartInquiryInput (+9 more)

### Community 41 - "utils.ts"
Cohesion: 0.32
Nodes (6): AdminSparePartsPage(), formatPrice(), clsx@^2.1.1, tailwind-merge@^3.5.0, clsx, tailwind-merge

### Community 42 - "my-bookings/page.tsx"
Cohesion: 0.16
Nodes (24): buildCustomerPricingSummary(), CUSTOMER_STATUS_STEPS, CustomerPricingSummary, CustomerStatusTone, CustomerStatusView, formatInr(), formatScheduleLabel(), formatVisitSlot() (+16 more)

### Community 43 - "appliance-mappings/page.tsx"
Cohesion: 0.13
Nodes (34): AdminApplianceMappingsContent(), AdminApplianceMappingsPage(), ApplianceTimeline(), displayDate(), EMPTY_PAGE, errorMessage(), CustomerBookingTimelineDetails(), dateLabel() (+26 more)

### Community 44 - "bookings/page.tsx"
Cohesion: 0.20
Nodes (21): EMPTY_TECHNICIANS, EMPTY_VISIT, formatVisitDate(), formatVisitTime(), ManageVisitsModal(), TechOption, VisitRecord, AdminBookingsPage() (+13 more)

### Community 45 - "services.ts"
Cohesion: 0.16
Nodes (9): APPLIANCE_CATEGORY_IMAGES, ApplianceCategory, ApplianceCategoryCardProps, AppliancesSection(), AC_SERVICE_IMAGE, Service, SERVICE_IMAGES, SERVICES (+1 more)

### Community 46 - "scripts"
Cohesion: 0.20
Nodes (10): scripts, build, dev, lint, lint:check, prepare, start, test (+2 more)

### Community 47 - "apiFetch"
Cohesion: 0.24
Nodes (21): AdminPartRequestsPage(), bookingLabel(), createIdempotencyKey(), dateLabel(), outstandingIssued(), partName(), refId(), remainingToIssue() (+13 more)

### Community 49 - "LeadFormModal.tsx"
Cohesion: 0.32
Nodes (6): LeadForm(), LeadFormProps, LeadFormType, LeadFormModal(), LeadFormModalProps, LeadFormType

### Community 50 - "TechnicianAuthContext.tsx"
Cohesion: 0.17
Nodes (12): clearStoredSession(), TechnicianAuthContext, TechnicianAuthProvider(), TechnicianAuthValue, TechnicianRequest, ApiRequestOptions, TechnicianLayout(), links (+4 more)

### Community 52 - "cloudinary.ts"
Cohesion: 0.83
Nodes (3): optimizeCloudinaryUrl(), optimizeGalleryImages(), pickProductGalleryImages()

### Community 56 - "quality-checks.sh"
Cohesion: 0.53
Nodes (8): changed(), check_commits(), check_format(), check_secrets(), check_tests_hint(), fail(), quality-checks.sh script, warn()

### Community 57 - "api-client.ts"
Cohesion: 0.22
Nodes (9): API_BASE_URL, normalizeApiBaseUrl(), ApiError, ApiRoute, buildApiUrl(), getErrorMessage(), isRawBody(), normalizeRoute() (+1 more)

### Community 60 - "ACSpecsTable.tsx"
Cohesion: 0.48
Nodes (6): ACSpecsTable(), ACSpecsTableProps, formatValue(), humanise(), normalise(), SpecRow

### Community 61 - "technician-api.ts"
Cohesion: 0.15
Nodes (19): useTechnicianAuth(), createIdempotencyKey(), query(), technicianApi(), TechnicianRequest, fields, labels, TechnicianJobSheetPage() (+11 more)

### Community 62 - "AuthContext.tsx"
Cohesion: 0.14
Nodes (15): AdminPartHelpPage(), HelpRequest, STATUSES, AdminShopSettingsPage(), ShopSettings, docStatusBadgeClass(), TechnicianDetailPage(), verificationBadgeClass() (+7 more)

### Community 63 - "technician.ts"
Cohesion: 0.17
Nodes (11): AddTechnicianPartRequest, ReturnInventoryPartRequest, TechnicianAddress, TechnicianCustomer, TechnicianInvoice, TechnicianJobSheetSaveRequest, TechnicianOtpResponse, TechnicianPartRequestStatus (+3 more)

### Community 64 - "checkout/page.tsx"
Cohesion: 0.36
Nodes (7): Cart, CheckoutPage(), Contact, Field(), money(), Quote, Row()

### Community 65 - "gst.ts"
Cohesion: 0.29
Nodes (14): openJobSheet(), openPartBill(), openRetailInvoice(), aggregatedServiceGst(), FIXXER_AC_SERVICE_SAC, FIXXER_SERVICE_GST_PERCENT, FIXXER_SERVICE_SAC, fixxerServiceSac() (+6 more)

### Community 66 - "schedule/page.tsx"
Cohesion: 0.19
Nodes (14): StaffSlotBooking, AdminSchedulePage(), BoardBooking, BoardTechnician, DaySchedule, errorText(), SelectedJob, shiftDay() (+6 more)

### Community 67 - "bookings/[id]/page.tsx"
Cohesion: 0.24
Nodes (10): AddPartModal(), catalogRupees(), formatRupees(), BookingDetailPage(), STATUS_TRANSITIONS, STATUSES, statusOptions(), isRunningJob() (+2 more)

### Community 68 - "feedback/page.tsx"
Cohesion: 0.29
Nodes (6): AdminFeedbackPage(), AdminFeedbackView, AdminUser, FeedbackEntry, FollowUp, STATUSES

### Community 69 - "job-sheet-defaults.ts"
Cohesion: 0.36
Nodes (8): addMonths(), blank(), buildJobSheetDefaults(), formatDate(), isGeneratedWarrantyDesc(), JobSheetPart, partLabel(), VISIT_CATEGORY

### Community 70 - "admin/layout.tsx"
Cohesion: 0.22
Nodes (6): NAV_ITEMS, NAV_SECTIONS, NavItem, NavSection, Theme, FixxerLogoProps

### Community 71 - "ops/page.tsx"
Cohesion: 0.33
Nodes (5): AdminOpsPage(), emptyThresholds, OverdueRow, REASONS, Thresholds

### Community 72 - "ShopSearchDialog.tsx"
Cohesion: 0.25
Nodes (6): itemClass, PageItem, PAGES, ShopSearchDialogProps, cmdk@^1.1.1, cmdk

### Community 73 - "vitest"
Cohesion: 0.25
Nodes (4): ADMIN_LIST_STATUS_ACTIONS, ADMIN_LIST_STATUS_FILTERS, TECHNICIAN_JOB_LIFECYCLE, vitest

### Community 74 - "amountInWords"
Cohesion: 0.83
Nodes (4): amountInWords(), convertWhole(), threeDigits(), twoDigits()

## Knowledge Gaps
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `admin-schedule.ts`, `ShopDesktopHome.tsx`, `lucide-react`, `ApplianceDetail.tsx`, `SparePartsPage.tsx`, `AdminOrderDetail.tsx`, `SparePartsEnquiryForm.tsx`, `LoginPageClient.tsx`, `BookingForm.tsx`, `settlements/[id]/page.tsx`, `package.json`, `useAuth`, `ACSortBar.tsx`, `ShopMaintenanceGate.tsx`, `parts/page.tsx`, `Navbar`, `components/SearchBar.tsx`, `dependencies`, `HeroOffersCarousel.tsx`, `ShopDock.tsx`, `ACFilterDrawer.tsx`, `next`, `app/orders/page.tsx`, `ACFilterSidebar.tsx`, `admin/page.tsx`, `cn`, `AdminOrdersList.tsx`, `offers/page.tsx`, `ShopNavbar`, `OrderDetailsClient.tsx`, `ShopLandingSections.tsx`, `ACDetailAccordion.tsx`, `app/layout.tsx`, `utils.ts`, `my-bookings/page.tsx`, `appliance-mappings/page.tsx`, `bookings/page.tsx`, `apiFetch`, `LeadFormModal.tsx`, `TechnicianAuthContext.tsx`, `technician-api.ts`, `AuthContext.tsx`, `checkout/page.tsx`, `schedule/page.tsx`, `bookings/[id]/page.tsx`, `feedback/page.tsx`, `admin/layout.tsx`, `ops/page.tsx`, `ShopSearchDialog.tsx`?**
  _High betweenness centrality (0.285) - this node is a cross-community bridge._
- **Should `ShopDesktopHome.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1471861471861472 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `ShopDesktopHome.tsx`, `lucide-react`, `ApplianceDetail.tsx`, `SparePartsPage.tsx`, `AdminOrderDetail.tsx`, `SparePartsEnquiryForm.tsx`, `LoginPageClient.tsx`, `BookingForm.tsx`, `react`, `settlements/[id]/page.tsx`, `package.json`, `useAuth`, `ACSortBar.tsx`, `parts/page.tsx`, `Navbar`, `components/SearchBar.tsx`, `dependencies`, `HeroOffersCarousel.tsx`, `ShopDock.tsx`, `ShopNavbar.tsx`, `ACFilterDrawer.tsx`, `app/orders/page.tsx`, `ACFilterSidebar.tsx`, `ACDetailDesktop.tsx`, `ACDetailMobile.tsx`, `admin/page.tsx`, `AdminOrdersList.tsx`, `ShopNavbar`, `OrderDetailsClient.tsx`, `ShopLandingSections.tsx`, `app/layout.tsx`, `utils.ts`, `my-bookings/page.tsx`, `appliance-mappings/page.tsx`, `bookings/page.tsx`, `services.ts`, `apiFetch`, `TechnicianAuthContext.tsx`, `technician-api.ts`, `AuthContext.tsx`, `checkout/page.tsx`, `schedule/page.tsx`, `bookings/[id]/page.tsx`, `admin/layout.tsx`, `ops/page.tsx`, `ShopSearchDialog.tsx`?**
  _High betweenness centrality (0.250) - this node is a cross-community bridge._
- **Should `lucide-react` be split into smaller, more focused modules?**
  _Cohesion score 0.053703703703703705 - nodes in this community are weakly interconnected._
- **Why does `useAuth()` connect `useAuth` to `lucide-react`, `ApplianceDetail.tsx`, `AdminOrderDetail.tsx`, `SparePartsEnquiryForm.tsx`, `LoginPageClient.tsx`, `BookingForm.tsx`, `settlements/[id]/page.tsx`, `ShopMaintenanceGate.tsx`, `Navbar`, `app/orders/page.tsx`, `admin/page.tsx`, `AdminOrdersList.tsx`, `offers/page.tsx`, `ShopNavbar`, `OrderDetailsClient.tsx`, `utils.ts`, `my-bookings/page.tsx`, `appliance-mappings/page.tsx`, `bookings/page.tsx`, `apiFetch`, `LeadFormModal.tsx`, `AuthContext.tsx`, `checkout/page.tsx`, `schedule/page.tsx`, `bookings/[id]/page.tsx`, `feedback/page.tsx`, `admin/layout.tsx`, `ops/page.tsx`?**
  _High betweenness centrality (0.121) - this node is a cross-community bridge._
- **Should `ApplianceDetail.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.0636523266022827 - nodes in this community are weakly interconnected._
- **Should `SparePartsPage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06623376623376623 - nodes in this community are weakly interconnected._