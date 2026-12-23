# Graph Report - fixer-frontend-erp  (2026-12-23)

## Corpus Check
- 271 files · ~189,516 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 6, .css 4, .log 1)

## Summary
- 1562 nodes · 4357 edges · 73 communities (66 shown, 7 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `55b75185`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- config.ts
- ShopDesktopHome.tsx
- lucide-react
- ApplianceDetail.tsx
- SparePartsPage.tsx
- my-bookings/page.tsx
- SparePartsEnquiryForm.tsx
- LoginPageClient.tsx
- BookingForm.tsx
- react
- settlements/[id]/page.tsx
- package.json
- useLoad
- JoinForm.tsx
- ShopMaintenanceGate.tsx
- compilerOptions
- components.json
- steps
- hiring/page.tsx
- Navbar
- components/SearchBar.tsx
- dependencies
- HeroOffersCarousel.tsx
- ShopDock.tsx
- ShopNavbar.tsx
- ACFilterDrawer.tsx
- next
- pay/page.tsx
- ACFilterSidebar.tsx
- ACDetailDesktop.tsx
- ACDetailMobile.tsx
- admin/page.tsx
- erp.ts
- AdminOrdersList.tsx
- offers/page.tsx
- performance/page.tsx
- OrderDetailsClient.tsx
- ShopLandingSections.tsx
- erp-ui.tsx
- ACProductOverview.tsx
- app/layout.tsx
- utils.ts
- erp/page.tsx
- appliance-mappings/page.tsx
- [date]/page.tsx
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
- technician.ts
- useAuth
- people/page.tsx
- checkout/page.tsx
- ShopPartHelpForm.tsx
- eslint.config.mjs
- ACProductCardMobile.tsx
- feedback/page.tsx
- technicians/[id]/page.tsx
- admin/layout.tsx
- technicians/page.tsx
- vitest

## God Nodes (most connected - your core abstractions)
1. `react` - 127 edges
2. `useAuth()` - 116 edges
3. `next` - 114 edges
4. `lucide-react` - 53 edges
5. `apiFetch()` - 48 edges
6. `useLoad()` - 41 edges
7. `DataTable()` - 37 edges
8. `Act()` - 37 edges
9. `useActions()` - 36 edges
10. `API_URL` - 35 edges

## Surprising Connections (you probably didn't know these)
- `AdminFeedbackPage()` --calls--> `useAuth()`  [EXTRACTED]
  app/admin/feedback/page.tsx → app/context/AuthContext.tsx
- `AppliancesSection()` --calls--> `useBooking()`  [EXTRACTED]
  app/components/AppliancesSection.tsx → app/context/BookingContext.tsx
- `AccountPage()` --calls--> `useAuth()`  [EXTRACTED]
  app/admin/account/page.tsx → app/context/AuthContext.tsx
- `AdminApplianceMappingsContent()` --calls--> `ConfirmActionDialog()`  [EXTRACTED]
  app/admin/appliance-mappings/page.tsx → app/components/ConfirmActionDialog.tsx
- `AdminApplianceMappingsContent()` --calls--> `useAuth()`  [EXTRACTED]
  app/admin/appliance-mappings/page.tsx → app/context/AuthContext.tsx

## Import Cycles
- None detected.

## Communities (73 total, 7 thin omitted)

### Community 0 - "config.ts"
Cohesion: 0.05
Nodes (80): AddPartModal(), catalogRupees(), formatRupees(), BookingDetailPage(), EMPTY_TECHNICIANS, EMPTY_VISIT, formatVisitDate(), formatVisitTime() (+72 more)

### Community 1 - "ShopDesktopHome.tsx"
Cohesion: 0.13
Nodes (14): presentation, APPLIANCES, brandsOf(), POPULAR_PART_SEARCHES, ProductRail(), PROMISES, SectionHeader(), ShopDesktopHome() (+6 more)

### Community 2 - "lucide-react"
Cohesion: 0.08
Nodes (19): ACDescriptionSections(), ACDescriptionSectionsProps, SectionHeading(), ServiceCard(), ACDetailStickyBarProps, ACMobileImageGalleryProps, ACFeatureList(), ACFeatureListProps (+11 more)

### Community 3 - "ApplianceDetail.tsx"
Cohesion: 0.06
Nodes (52): sanitizeProductHtml(), Accordion(), Appliance, ApplianceDetail(), formatSpecValue(), humanizeKey(), inr(), InstallOption (+44 more)

### Community 4 - "SparePartsPage.tsx"
Cohesion: 0.07
Nodes (44): ApplianceShopPage(), CATEGORIES, CATEGORY_API_TYPE, FilterOptions(), Filters, SortKey, SORTS, Category (+36 more)

### Community 5 - "my-bookings/page.tsx"
Cohesion: 0.06
Nodes (65): AdminApplianceOrderDetailPage(), AdminOrderDetail(), storedSupplyType(), AdminSparePartOrderDetailPage(), openPartBill(), openRetailInvoice(), amountInWords(), convertWhole() (+57 more)

### Community 6 - "SparePartsEnquiryForm.tsx"
Cohesion: 0.12
Nodes (24): ACTechnicalDescription(), ACTechnicalDescriptionProps, hasTechnicalDescription(), LegacySpecsTables(), SectionHeading(), SpecsTable(), TechnicalSection(), TechnicalSectionProps (+16 more)

### Community 7 - "LoginPageClient.tsx"
Cohesion: 0.17
Nodes (20): PendingBookingConfirmDialog(), Props, BookingContext, BookingContextType, CreatePartInquiryInput, PartInquiry, PartInquiryItem, BOOKING_FLOW_SOURCE (+12 more)

### Community 8 - "BookingForm.tsx"
Cohesion: 0.16
Nodes (19): BookingForm(), BookingFormProps, Choice(), fromISO(), getServiceNow(), iconFor(), IconInput(), isSlotAvailable() (+11 more)

### Community 9 - "react"
Cohesion: 0.13
Nodes (14): ACSortBar(), getSortIcon(), SORT_OPTIONS, LINK_TABS, LinkTab(), MobileBottomNav(), MobileBottomNavProps, TabCell() (+6 more)

### Community 10 - "settlements/[id]/page.tsx"
Cohesion: 0.07
Nodes (70): actionTitle(), AdminSettlementDetailPage(), Confirmation, confirmationDetailsFor(), createAdjustmentIdempotencyKey(), DraftAction, DraftDialog(), DraftDialogProps (+62 more)

### Community 11 - "package.json"
Cohesion: 0.13
Nodes (21): devDependencies, prettier@3.10.1, tailwindcss@^4, @tailwindcss/postcss@^4, @types/js-cookie@^3.0.6, @types/node@^20, @types/react@^19, @types/react-dom@^19 (+13 more)

### Community 12 - "useLoad"
Cohesion: 0.18
Nodes (41): Act(), DataTable(), errorText(), num(), PartPicker(), Tabs(), useActions(), useLoad() (+33 more)

### Community 13 - "JoinForm.tsx"
Cohesion: 0.09
Nodes (42): GoogleSignInButton(), Props, codeOf(), Field(), Heading(), JoinForm(), Note(), Primary() (+34 more)

### Community 14 - "ShopMaintenanceGate.tsx"
Cohesion: 0.25
Nodes (7): CartLayout(), CheckoutLayout(), ShopMaintenanceGate(), getShopStatus(), ShopStatus, OrdersLayout(), ShopLayout()

### Community 15 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 16 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 17 - "steps"
Cohesion: 0.08
Nodes (25): env, name, runs-on, steps, timeout-minutes, concurrency, cancel-in-progress, group (+17 more)

### Community 18 - "hiring/page.tsx"
Cohesion: 0.12
Nodes (31): Filter(), Loading(), Applicant(), ApplicantPage(), Checks(), Facts(), Applications(), Hiring() (+23 more)

### Community 19 - "Navbar"
Cohesion: 0.13
Nodes (22): EXPLORE_LINKS, Footer(), LEGAL_LINKS, NAV_LINKS, Navbar(), InsurancePage(), metadata, PrivacyPage() (+14 more)

### Community 20 - "components/SearchBar.tsx"
Cohesion: 0.17
Nodes (8): IndiaMartHero(), SearchBar(), SearchBarProps, SearchSuggestion, SuggestionGroups, ApplianceTypeCategory, fetchSuggestions(), SparePart

### Community 21 - "dependencies"
Cohesion: 0.11
Nodes (18): dependencies, class-variance-authority@^0.7.1, cmdk@^1.1.1, cn@^0.5.0, js-cookie@^3.0.5, lucide-react@^0.544.0, motion@^14.6.0, next@16.4.6 (+10 more)

### Community 22 - "HeroOffersCarousel.tsx"
Cohesion: 0.33
Nodes (5): CAROUSEL_IMAGES, ApiOffer, getHomeOffers(), getShopOffers(), isSafeOfferHref()

### Community 23 - "ShopDock.tsx"
Cohesion: 0.13
Nodes (19): DockButton(), DockItem, ShopDock(), ShopDockProps, itemClass, PageItem, PAGES, ShopSearchDialog() (+11 more)

### Community 24 - "ShopNavbar.tsx"
Cohesion: 0.18
Nodes (12): SHOP_PATHS, TRUST_POINTS, mobileTrust, ShopCategorySwitch(), DEPARTMENT_LINKS, isAppliancesShopRoute(), isShopRoute(), isSparePartsShopRoute() (+4 more)

### Community 25 - "ACFilterDrawer.tsx"
Cohesion: 0.14
Nodes (19): AccordionItem(), AccordionItemProps, ACDetailAccordion(), ACDetailAccordionProps, formatValue(), humanise(), ServiceRow(), ACFilterDrawer() (+11 more)

### Community 26 - "next"
Cohesion: 0.17
Nodes (15): DifferenceSection(), POINTS, FloatingCallButton(), Hero(), TRUST_ITEMS, HeroOffersCarousel(), HiringBanner(), isHiring() (+7 more)

### Community 27 - "pay/page.tsx"
Cohesion: 0.19
Nodes (24): Badge(), technicianOptions(), useTechnicians(), APPLIES, decide(), labelIn(), MODES, PayPage() (+16 more)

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

### Community 32 - "erp.ts"
Cohesion: 0.16
Nodes (20): BookingMoney(), Expense, METHODS, PayForm(), Payment, Receipt, addsUp(), ErpUser (+12 more)

### Community 33 - "AdminOrdersList.tsx"
Cohesion: 0.39
Nodes (5): AdminApplianceOrdersPage(), AdminOrdersList(), OrderType, STATUSES, AdminSparePartOrdersPage()

### Community 34 - "offers/page.tsx"
Cohesion: 0.36
Nodes (7): AdminOffersPage(), campaignStatus(), dateTimeInput(), EMPTY_FORM, Field(), Offer, OfferForm

### Community 35 - "performance/page.tsx"
Cohesion: 0.16
Nodes (18): emptyPage, Filters, generatePerformanceSummary(), getPerformanceSummary(), listPerformanceSummaries(), AdminTechnicianOption, CustomerHistoryAppliance, CustomerProfile (+10 more)

### Community 36 - "OrderDetailsClient.tsx"
Cohesion: 0.10
Nodes (25): Cart, CartItem, CartPage(), Coupon, InstallOption, money(), Quote, date() (+17 more)

### Community 37 - "ShopLandingSections.tsx"
Cohesion: 0.14
Nodes (23): mergePages(), ShopAllProductsPage(), ShopApplianceCategories(), ShopAppliancePromo(), selectDeals(), ShopDealsSection(), ShopHero(), ShopHomePage() (+15 more)

### Community 38 - "erp-ui.tsx"
Cohesion: 0.18
Nodes (16): AccountPage(), Field(), FormDialog(), FormSpec, FormValues, Head, Notice(), Option (+8 more)

### Community 39 - "ACProductOverview.tsx"
Cohesion: 0.43
Nodes (7): ACProductOverview(), ACProductOverviewProps, Benefit(), formatCurrency(), formatText(), Highlight(), toNumber()

### Community 40 - "app/layout.tsx"
Cohesion: 0.17
Nodes (12): BookingModal(), DESKTOP_POINTS, GoogleAuthProvider(), AuthProvider(), BookingProvider(), inter, metadata, newsreader (+4 more)

### Community 41 - "utils.ts"
Cohesion: 0.32
Nodes (6): AdminSparePartsPage(), formatPrice(), clsx@^2.1.1, tailwind-merge@^3.5.0, clsx, tailwind-merge

### Community 42 - "erp/page.tsx"
Cohesion: 0.17
Nodes (17): Cards(), Case(), CasePromise, Desk(), DUE_FIELDS(), ErpPage(), EVENT_ICONS, Found (+9 more)

### Community 43 - "appliance-mappings/page.tsx"
Cohesion: 0.13
Nodes (35): AdminApplianceMappingsContent(), AdminApplianceMappingsPage(), ApplianceTimeline(), displayDate(), EMPTY_PAGE, errorMessage(), CustomerBookingTimelineDetails(), dateLabel() (+27 more)

### Community 44 - "[date]/page.tsx"
Cohesion: 0.33
Nodes (13): AdminPerformanceDetailPage(), idText(), AdminPerformancePage(), SummaryRow(), ErrorState(), formatAmount(), formatDuration(), formatTimestamp() (+5 more)

### Community 45 - "services.ts"
Cohesion: 0.11
Nodes (16): APPLIANCE_CATEGORY_IMAGES, ApplianceCategory, ApplianceCategoryCardProps, AppliancesSection(), PROMPTS, SERVICE_ORDER, ServicePickerSection(), SHORT_NAMES (+8 more)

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
Cohesion: 0.13
Nodes (13): clearStoredSession(), TechnicianAuthContext, TechnicianAuthProvider(), TechnicianAuthValue, TechnicianRequest, ApiRequestOptions, TechnicianLayout(), TechnicianLoginPage() (+5 more)

### Community 52 - "cloudinary.ts"
Cohesion: 0.83
Nodes (3): optimizeCloudinaryUrl(), optimizeGalleryImages(), pickProductGalleryImages()

### Community 56 - "quality-checks.sh"
Cohesion: 0.53
Nodes (8): changed(), check_commits(), check_format(), check_secrets(), check_tests_hint(), fail(), quality-checks.sh script, warn()

### Community 57 - "api-client.ts"
Cohesion: 0.24
Nodes (9): normalizeApiBaseUrl(), ApiError, ApiRoute, buildApiUrl(), getErrorMessage(), isRawBody(), normalizeRoute(), readResponse() (+1 more)

### Community 60 - "ACSpecsTable.tsx"
Cohesion: 0.48
Nodes (6): ACSpecsTable(), ACSpecsTableProps, formatValue(), humanise(), normalise(), SpecRow

### Community 61 - "technician.ts"
Cohesion: 0.10
Nodes (39): useTechnicianAuth(), createIdempotencyKey(), query(), technicianApi(), TechnicianRequest, fields, labels, TechnicianJobSheetPage() (+31 more)

### Community 62 - "useAuth"
Cohesion: 0.09
Nodes (23): Lead, LeadsPage(), AdminOpsPage(), emptyThresholds, OverdueRow, REASONS, Thresholds, AdminPartHelpPage() (+15 more)

### Community 63 - "people/page.tsx"
Cohesion: 0.22
Nodes (13): FormField, Icon(), IconAct(), Technician, Attendance, Day(), PayRun, Shift (+5 more)

### Community 64 - "checkout/page.tsx"
Cohesion: 0.36
Nodes (7): Cart, CheckoutPage(), Contact, Field(), money(), Quote, Row()

### Community 65 - "ShopPartHelpForm.tsx"
Cohesion: 0.29
Nodes (9): InfoStrip(), ReviewRow(), ShopPartHelpForm(), SparePartOption, Step, STEP_LABELS, StepHeading(), isValidPhone() (+1 more)

### Community 66 - "eslint.config.mjs"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 67 - "ACProductCardMobile.tsx"
Cohesion: 0.50
Nodes (4): ACProduct, ACProductCardMobile(), ACProductCardMobileProps, formatAcType()

### Community 68 - "feedback/page.tsx"
Cohesion: 0.29
Nodes (6): AdminFeedbackPage(), AdminFeedbackView, AdminUser, FeedbackEntry, FollowUp, STATUSES

### Community 69 - "technicians/[id]/page.tsx"
Cohesion: 0.83
Nodes (3): docStatusBadgeClass(), TechnicianDetailPage(), verificationBadgeClass()

### Community 70 - "admin/layout.tsx"
Cohesion: 0.21
Nodes (10): AdminLayout(), NAV_ITEMS, NAV_SECTIONS, NavItem, NavSection, Theme, AdminLoginPage(), FixxerLogo() (+2 more)

### Community 71 - "technicians/page.tsx"
Cohesion: 0.67
Nodes (3): FilterTab, TechniciansPage(), verificationBadgeClass()

### Community 73 - "vitest"
Cohesion: 0.25
Nodes (4): ADMIN_LIST_STATUS_ACTIONS, ADMIN_LIST_STATUS_FILTERS, TECHNICIAN_JOB_LIFECYCLE, vitest

## Knowledge Gaps
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `config.ts`, `ShopDesktopHome.tsx`, `lucide-react`, `ApplianceDetail.tsx`, `SparePartsPage.tsx`, `my-bookings/page.tsx`, `SparePartsEnquiryForm.tsx`, `LoginPageClient.tsx`, `BookingForm.tsx`, `settlements/[id]/page.tsx`, `package.json`, `useLoad`, `JoinForm.tsx`, `ShopMaintenanceGate.tsx`, `hiring/page.tsx`, `Navbar`, `components/SearchBar.tsx`, `dependencies`, `HeroOffersCarousel.tsx`, `ShopDock.tsx`, `ShopNavbar.tsx`, `ACFilterDrawer.tsx`, `next`, `pay/page.tsx`, `ACFilterSidebar.tsx`, `admin/page.tsx`, `erp.ts`, `AdminOrdersList.tsx`, `offers/page.tsx`, `performance/page.tsx`, `OrderDetailsClient.tsx`, `ShopLandingSections.tsx`, `erp-ui.tsx`, `app/layout.tsx`, `utils.ts`, `erp/page.tsx`, `appliance-mappings/page.tsx`, `[date]/page.tsx`, `services.ts`, `apiFetch`, `LeadFormModal.tsx`, `TechnicianAuthContext.tsx`, `technician.ts`, `useAuth`, `people/page.tsx`, `checkout/page.tsx`, `ShopPartHelpForm.tsx`, `feedback/page.tsx`, `technicians/[id]/page.tsx`, `admin/layout.tsx`, `technicians/page.tsx`?**
  _High betweenness centrality (0.279) - this node is a cross-community bridge._
- **Should `config.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05482456140350877 - nodes in this community are weakly interconnected._
- **Why does `next` connect `Navbar` to `config.ts`, `ShopDesktopHome.tsx`, `lucide-react`, `ApplianceDetail.tsx`, `SparePartsPage.tsx`, `my-bookings/page.tsx`, `SparePartsEnquiryForm.tsx`, `LoginPageClient.tsx`, `BookingForm.tsx`, `react`, `settlements/[id]/page.tsx`, `package.json`, `useLoad`, `JoinForm.tsx`, `hiring/page.tsx`, `components/SearchBar.tsx`, `dependencies`, `HeroOffersCarousel.tsx`, `ShopDock.tsx`, `ShopNavbar.tsx`, `ACFilterDrawer.tsx`, `next`, `pay/page.tsx`, `ACFilterSidebar.tsx`, `ACDetailDesktop.tsx`, `ACDetailMobile.tsx`, `admin/page.tsx`, `AdminOrdersList.tsx`, `performance/page.tsx`, `OrderDetailsClient.tsx`, `ShopLandingSections.tsx`, `erp-ui.tsx`, `app/layout.tsx`, `utils.ts`, `erp/page.tsx`, `appliance-mappings/page.tsx`, `[date]/page.tsx`, `services.ts`, `apiFetch`, `TechnicianAuthContext.tsx`, `technician.ts`, `useAuth`, `people/page.tsx`, `checkout/page.tsx`, `ShopPartHelpForm.tsx`, `ACProductCardMobile.tsx`, `technicians/[id]/page.tsx`, `admin/layout.tsx`, `technicians/page.tsx`?**
  _High betweenness centrality (0.230) - this node is a cross-community bridge._
- **Should `ShopDesktopHome.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.13043478260869565 - nodes in this community are weakly interconnected._
- **Why does `useAuth()` connect `useAuth` to `config.ts`, `ApplianceDetail.tsx`, `my-bookings/page.tsx`, `SparePartsEnquiryForm.tsx`, `LoginPageClient.tsx`, `BookingForm.tsx`, `settlements/[id]/page.tsx`, `useLoad`, `JoinForm.tsx`, `ShopMaintenanceGate.tsx`, `Navbar`, `ShopNavbar.tsx`, `pay/page.tsx`, `admin/page.tsx`, `erp.ts`, `AdminOrdersList.tsx`, `offers/page.tsx`, `performance/page.tsx`, `OrderDetailsClient.tsx`, `ShopLandingSections.tsx`, `erp-ui.tsx`, `utils.ts`, `erp/page.tsx`, `appliance-mappings/page.tsx`, `[date]/page.tsx`, `apiFetch`, `LeadFormModal.tsx`, `people/page.tsx`, `checkout/page.tsx`, `ShopPartHelpForm.tsx`, `feedback/page.tsx`, `technicians/[id]/page.tsx`, `admin/layout.tsx`, `technicians/page.tsx`?**
  _High betweenness centrality (0.118) - this node is a cross-community bridge._
- **Should `lucide-react` be split into smaller, more focused modules?**
  _Cohesion score 0.08374384236453201 - nodes in this community are weakly interconnected._
- **Should `ApplianceDetail.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06169772256728778 - nodes in this community are weakly interconnected._