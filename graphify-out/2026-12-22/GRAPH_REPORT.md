# Graph Report - fixer-frontend-erp  (2026-12-22)

## Corpus Check
- 262 files · ~180,316 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 6, .css 4, .log 1)

## Summary
- 1467 nodes · 4001 edges · 76 communities (67 shown, 9 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `764ac9f7`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- bookings/[id]/page.tsx
- ShopDesktopHome.tsx
- dialog.tsx
- ApplianceDetail.tsx
- SparePartsPage.tsx
- my-bookings/page.tsx
- SparePartsEnquiryForm.tsx
- LoginPageClient.tsx
- BookingForm.tsx
- react
- settlements/[id]/page.tsx
- package.json
- useAuth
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
- ShopNavbar.tsx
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
- ShopNavbar
- cart/page.tsx
- ShopLandingSections.tsx
- ACDetailAccordion.tsx
- ACProductOverview.tsx
- app/layout.tsx
- ShopSearchDialog.tsx
- ShopPartHelpForm.tsx
- appliance-mappings/page.tsx
- lucide-react
- services.ts
- scripts
- command.tsx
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
- OrderDetailsClient.tsx
- MobileBottomNav.tsx
- ProductGrid.tsx
- feedback/page.tsx
- technician/login/page.tsx
- admin/layout.tsx
- ops/page.tsx
- ACProductCard.tsx
- ACDescriptionSections.tsx
- technicians/[id]/page.tsx
- cn

## God Nodes (most connected - your core abstractions)
1. `react` - 124 edges
2. `useAuth()` - 114 edges
3. `next` - 108 edges
4. `lucide-react` - 53 edges
5. `apiFetch()` - 46 edges
6. `useLoad()` - 36 edges
7. `API_URL` - 35 edges
8. `DataTable()` - 34 edges
9. `useActions()` - 31 edges
10. `Act()` - 31 edges

## Surprising Connections (you probably didn't know these)
- `AdminFeedbackPage()` --calls--> `useAuth()`  [EXTRACTED]
  app/admin/feedback/page.tsx → app/context/AuthContext.tsx
- `AdminOpsPage()` --calls--> `useAuth()`  [EXTRACTED]
  app/admin/ops/page.tsx → app/context/AuthContext.tsx
- `AdminPartHelpPage()` --calls--> `useAuth()`  [EXTRACTED]
  app/admin/part-help/page.tsx → app/context/AuthContext.tsx
- `AdminShopSettingsPage()` --calls--> `useAuth()`  [EXTRACTED]
  app/admin/shop-settings/page.tsx → app/context/AuthContext.tsx
- `BookingContextType` --references--> `PendingBookingDraft`  [EXTRACTED]
  app/context/BookingContext.tsx → app/lib/pending-booking.ts

## Import Cycles
- None detected.

## Communities (76 total, 9 thin omitted)

### Community 0 - "bookings/[id]/page.tsx"
Cohesion: 0.05
Nodes (82): AddPartModal(), catalogRupees(), formatRupees(), BookingDetailPage(), EMPTY_TECHNICIANS, EMPTY_VISIT, formatVisitDate(), formatVisitTime() (+74 more)

### Community 1 - "ShopDesktopHome.tsx"
Cohesion: 0.18
Nodes (10): presentation, APPLIANCES, brandsOf(), POPULAR_PART_SEARCHES, ProductRail(), PROMISES, SectionHeader(), ShopDesktopHome() (+2 more)

### Community 2 - "dialog.tsx"
Cohesion: 0.28
Nodes (18): DraftDialog(), ConfirmActionDialog(), Props, OrderCancelDialog(), Props, ShopPartHelpSection(), Button(), buttonVariants (+10 more)

### Community 3 - "ApplianceDetail.tsx"
Cohesion: 0.06
Nodes (52): sanitizeProductHtml(), Accordion(), Appliance, ApplianceDetail(), formatSpecValue(), humanizeKey(), inr(), InstallOption (+44 more)

### Community 4 - "SparePartsPage.tsx"
Cohesion: 0.07
Nodes (41): ApplianceShopPage(), CATEGORIES, CATEGORY_API_TYPE, FilterOptions(), Filters, SortKey, SORTS, Category (+33 more)

### Community 5 - "my-bookings/page.tsx"
Cohesion: 0.06
Nodes (68): AdminApplianceOrderDetailPage(), AdminOrderDetail(), storedSupplyType(), AdminSparePartOrderDetailPage(), openJobSheet(), openPartBill(), openRetailInvoice(), amountInWords() (+60 more)

### Community 6 - "SparePartsEnquiryForm.tsx"
Cohesion: 0.12
Nodes (24): ACTechnicalDescription(), ACTechnicalDescriptionProps, hasTechnicalDescription(), LegacySpecsTables(), SectionHeading(), SpecsTable(), TechnicalSection(), TechnicalSectionProps (+16 more)

### Community 7 - "LoginPageClient.tsx"
Cohesion: 0.17
Nodes (22): GoogleSignInButton(), Props, PendingBookingConfirmDialog(), Props, isValidPhone(), normalizePhone(), BOOKING_FLOW_SOURCE, clearPendingBookingDraft() (+14 more)

### Community 8 - "BookingForm.tsx"
Cohesion: 0.14
Nodes (21): BookingForm(), BookingFormProps, Choice(), fromISO(), getServiceNow(), iconFor(), IconInput(), isSlotAvailable() (+13 more)

### Community 9 - "react"
Cohesion: 0.14
Nodes (19): AppliancesSection(), InsuranceBanner(), BookingContext, BookingContextType, CreatePartInquiryInput, PartInquiry, PartInquiryItem, useBooking() (+11 more)

### Community 10 - "settlements/[id]/page.tsx"
Cohesion: 0.06
Nodes (75): AdminPerformanceDetailPage(), idText(), AdminPerformancePage(), emptyPage, Filters, SummaryRow(), ErrorState(), formatAmount() (+67 more)

### Community 11 - "package.json"
Cohesion: 0.10
Nodes (26): eslintConfig, devDependencies, eslint@^9, eslint-config-next@16.4.3, prettier@3.10.1, tailwindcss@^4, @tailwindcss/postcss@^4, @types/js-cookie@^3.0.6 (+18 more)

### Community 12 - "useAuth"
Cohesion: 0.06
Nodes (130): AccountPage(), BookingMoney(), Expense, METHODS, PayForm(), Payment, Receipt, Act() (+122 more)

### Community 13 - "next"
Cohesion: 0.10
Nodes (11): ACDetailStickyBarProps, ACProduct, ACProductCardMobile(), ACProductCardMobileProps, formatAcType(), ACSortBar(), getSortIcon(), SORT_OPTIONS (+3 more)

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
Cohesion: 0.29
Nodes (11): TechnicianJobDetailPage(), filters, TechnicianJobsPage(), TechnicianDashboard(), jobAddress(), jobCustomer(), jobId(), jobService() (+3 more)

### Community 19 - "Navbar"
Cohesion: 0.17
Nodes (16): AdminLoginPage(), FixxerLogo(), FixxerLogoProps, EXPLORE_LINKS, Footer(), LEGAL_LINKS, NAV_LINKS, Navbar() (+8 more)

### Community 20 - "components/SearchBar.tsx"
Cohesion: 0.17
Nodes (8): IndiaMartHero(), SearchBar(), SearchBarProps, SearchSuggestion, SuggestionGroups, ApplianceTypeCategory, fetchSuggestions(), SparePart

### Community 21 - "dependencies"
Cohesion: 0.12
Nodes (17): dependencies, clsx@^2.1.1, cmdk@^1.1.1, cn@^0.5.0, js-cookie@^3.0.5, lucide-react@^0.544.0, motion@^14.6.0, next@16.4.3 (+9 more)

### Community 22 - "HeroOffersCarousel.tsx"
Cohesion: 0.24
Nodes (8): Hero(), TRUST_ITEMS, CAROUSEL_IMAGES, HeroOffersCarousel(), ApiOffer, getHomeOffers(), getShopOffers(), isSafeOfferHref()

### Community 23 - "ShopDock.tsx"
Cohesion: 0.27
Nodes (11): DockButton(), DockItem, ShopDock(), ShopDockProps, Separator(), Tooltip(), TooltipContent(), TooltipProvider() (+3 more)

### Community 24 - "ShopNavbar.tsx"
Cohesion: 0.19
Nodes (11): SHOP_PATHS, TRUST_POINTS, mobileTrust, ShopCategorySwitch(), DEPARTMENT_LINKS, isAppliancesShopRoute(), isSparePartsShopRoute(), matchesRoute() (+3 more)

### Community 25 - "ACFilterDrawer.tsx"
Cohesion: 0.23
Nodes (12): ACFilterDrawer(), CAPACITY_OPTIONS, ChoiceButton(), DEFAULT_FILTERS, FilterSection(), FilterState, getActiveFilterCount(), getFiltersFromParams() (+4 more)

### Community 26 - "app/page.tsx"
Cohesion: 0.18
Nodes (12): DifferenceSection(), POINTS, FloatingCallButton(), HomeShopSection(), PROMPTS, SERVICE_ORDER, ServicePickerSection(), SHORT_NAMES (+4 more)

### Community 27 - "app/orders/page.tsx"
Cohesion: 0.23
Nodes (12): applianceProductHref(), date(), Filter, hasInstallation(), money(), Order, OrderItem, OrdersPage() (+4 more)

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
Cohesion: 0.23
Nodes (12): mergePages(), ShopAllProductsPage(), ShopHero(), ShopHomePage(), ShopNavbar(), Props, SearchBar(), useShopHome() (+4 more)

### Community 36 - "cart/page.tsx"
Cohesion: 0.29
Nodes (7): Cart, CartItem, CartPage(), Coupon, InstallOption, money(), Quote

### Community 37 - "ShopLandingSections.tsx"
Cohesion: 0.27
Nodes (11): ShopApplianceCategories(), ShopAppliancePromo(), selectDeals(), ShopDealsSection(), ShopLandingSections(), ApiShopCard, getShopHome(), isPagination() (+3 more)

### Community 38 - "ACDetailAccordion.tsx"
Cohesion: 0.43
Nodes (7): AccordionItem(), AccordionItemProps, ACDetailAccordion(), ACDetailAccordionProps, formatValue(), humanise(), ServiceRow()

### Community 39 - "ACProductOverview.tsx"
Cohesion: 0.43
Nodes (7): ACProductOverview(), ACProductOverviewProps, Benefit(), formatCurrency(), formatText(), Highlight(), toNumber()

### Community 40 - "app/layout.tsx"
Cohesion: 0.20
Nodes (11): BookingModal(), GoogleAuthProvider(), AuthProvider(), BookingProvider(), inter, metadata, newsreader, RootLayout() (+3 more)

### Community 41 - "ShopSearchDialog.tsx"
Cohesion: 0.19
Nodes (10): AdminSparePartsPage(), itemClass, PageItem, PAGES, ShopSearchDialog(), ShopSearchDialogProps, cn(), formatPrice() (+2 more)

### Community 42 - "ShopPartHelpForm.tsx"
Cohesion: 0.36
Nodes (7): InfoStrip(), ReviewRow(), ShopPartHelpForm(), SparePartOption, Step, STEP_LABELS, StepHeading()

### Community 43 - "appliance-mappings/page.tsx"
Cohesion: 0.08
Nodes (58): AdminApplianceMappingsContent(), AdminApplianceMappingsPage(), ApplianceTimeline(), displayDate(), EMPTY_PAGE, errorMessage(), CustomerBookingTimelineDetails(), dateLabel() (+50 more)

### Community 44 - "lucide-react"
Cohesion: 0.15
Nodes (9): ACMobileImageGalleryProps, ACFeatureList(), ACFeatureListProps, formatValue(), ACImageGalleryProps, Badge(), TrustBadgeStrip(), TrustBadgeStripProps (+1 more)

### Community 45 - "services.ts"
Cohesion: 0.20
Nodes (7): APPLIANCE_CATEGORY_IMAGES, ApplianceCategory, ApplianceCategoryCardProps, AC_SERVICE_IMAGE, Service, SERVICE_IMAGES, SubCategory

### Community 46 - "scripts"
Cohesion: 0.20
Nodes (10): scripts, build, dev, lint, lint:check, prepare, start, test (+2 more)

### Community 47 - "command.tsx"
Cohesion: 0.35
Nodes (10): LINKS, ShopCommand(), Command(), CommandDialog(), CommandEmpty(), CommandGroup(), CommandInput(), CommandItem() (+2 more)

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
Cohesion: 0.27
Nodes (9): API_BASE_URL, normalizeApiBaseUrl(), ApiError, ApiRoute, buildApiUrl(), getErrorMessage(), isRawBody(), normalizeRoute() (+1 more)

### Community 60 - "ACSpecsTable.tsx"
Cohesion: 0.48
Nodes (6): ACSpecsTable(), ACSpecsTableProps, formatValue(), humanise(), normalise(), SpecRow

### Community 61 - "technician-api.ts"
Cohesion: 0.20
Nodes (14): createIdempotencyKey(), query(), technicianApi(), TechnicianRequest, fields, labels, TechnicianJobSheetPage(), TechnicianTransactionsPage() (+6 more)

### Community 62 - "AuthContext.tsx"
Cohesion: 0.12
Nodes (14): AdminPartHelpPage(), HelpRequest, STATUSES, AdminShopSettingsPage(), ShopSettings, FilterTab, TechniciansPage(), verificationBadgeClass() (+6 more)

### Community 63 - "technician.ts"
Cohesion: 0.18
Nodes (10): AddTechnicianPartRequest, ReturnInventoryPartRequest, TechnicianAddress, TechnicianCustomer, TechnicianInvoice, TechnicianJobSheetSaveRequest, TechnicianOtpResponse, TechnicianPartUsage (+2 more)

### Community 64 - "checkout/page.tsx"
Cohesion: 0.36
Nodes (7): Cart, CheckoutPage(), Contact, Field(), money(), Quote, Row()

### Community 65 - "OrderDetailsClient.tsx"
Cohesion: 0.39
Nodes (6): date(), money(), Order, OrderDetailsClient(), Tracking, OrderDetailsPage()

### Community 66 - "MobileBottomNav.tsx"
Cohesion: 0.53
Nodes (5): LINK_TABS, LinkTab(), MobileBottomNav(), MobileBottomNavProps, TabCell()

### Community 67 - "ProductGrid.tsx"
Cohesion: 0.36
Nodes (6): ProductCardSkeleton(), Props, ShopProductGridSkeleton(), ProductGrid(), Props, SparePart

### Community 68 - "feedback/page.tsx"
Cohesion: 0.29
Nodes (6): AdminFeedbackPage(), AdminFeedbackView, AdminUser, FeedbackEntry, FollowUp, STATUSES

### Community 70 - "admin/layout.tsx"
Cohesion: 0.33
Nodes (5): NAV_ITEMS, NAV_SECTIONS, NavItem, NavSection, Theme

### Community 71 - "ops/page.tsx"
Cohesion: 0.33
Nodes (5): AdminOpsPage(), emptyThresholds, OverdueRow, REASONS, Thresholds

### Community 72 - "ACProductCard.tsx"
Cohesion: 0.47
Nodes (5): ACProduct, ACProductCard(), ACProductCardProps, formatAcType(), SpecChip()

### Community 73 - "ACDescriptionSections.tsx"
Cohesion: 0.60
Nodes (4): ACDescriptionSections(), ACDescriptionSectionsProps, SectionHeading(), ServiceCard()

### Community 74 - "technicians/[id]/page.tsx"
Cohesion: 0.83
Nodes (3): docStatusBadgeClass(), TechnicianDetailPage(), verificationBadgeClass()

## Knowledge Gaps
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `bookings/[id]/page.tsx`, `ShopDesktopHome.tsx`, `dialog.tsx`, `ApplianceDetail.tsx`, `SparePartsPage.tsx`, `my-bookings/page.tsx`, `SparePartsEnquiryForm.tsx`, `LoginPageClient.tsx`, `BookingForm.tsx`, `settlements/[id]/page.tsx`, `package.json`, `useAuth`, `next`, `ShopMaintenanceGate.tsx`, `parts/page.tsx`, `Navbar`, `components/SearchBar.tsx`, `dependencies`, `HeroOffersCarousel.tsx`, `ShopDock.tsx`, `ShopNavbar.tsx`, `ACFilterDrawer.tsx`, `app/page.tsx`, `app/orders/page.tsx`, `ACFilterSidebar.tsx`, `admin/page.tsx`, `cn`, `AdminOrdersList.tsx`, `offers/page.tsx`, `ShopNavbar`, `cart/page.tsx`, `ShopLandingSections.tsx`, `ACDetailAccordion.tsx`, `app/layout.tsx`, `ShopSearchDialog.tsx`, `ShopPartHelpForm.tsx`, `appliance-mappings/page.tsx`, `lucide-react`, `command.tsx`, `LeadFormModal.tsx`, `TechnicianAuthContext.tsx`, `technician-api.ts`, `AuthContext.tsx`, `checkout/page.tsx`, `OrderDetailsClient.tsx`, `MobileBottomNav.tsx`, `feedback/page.tsx`, `technician/login/page.tsx`, `admin/layout.tsx`, `ops/page.tsx`, `technicians/[id]/page.tsx`, `cn`?**
  _High betweenness centrality (0.262) - this node is a cross-community bridge._
- **Should `bookings/[id]/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.050915211445402904 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `bookings/[id]/page.tsx`, `ShopDesktopHome.tsx`, `ApplianceDetail.tsx`, `SparePartsPage.tsx`, `my-bookings/page.tsx`, `SparePartsEnquiryForm.tsx`, `LoginPageClient.tsx`, `BookingForm.tsx`, `react`, `settlements/[id]/page.tsx`, `package.json`, `useAuth`, `parts/page.tsx`, `Navbar`, `components/SearchBar.tsx`, `dependencies`, `HeroOffersCarousel.tsx`, `ShopDock.tsx`, `ShopNavbar.tsx`, `ACFilterDrawer.tsx`, `app/page.tsx`, `app/orders/page.tsx`, `ACFilterSidebar.tsx`, `ACDetailDesktop.tsx`, `ACDetailMobile.tsx`, `admin/page.tsx`, `AdminOrdersList.tsx`, `ShopNavbar`, `cart/page.tsx`, `ShopLandingSections.tsx`, `app/layout.tsx`, `ShopSearchDialog.tsx`, `ShopPartHelpForm.tsx`, `appliance-mappings/page.tsx`, `services.ts`, `command.tsx`, `TechnicianAuthContext.tsx`, `technician-api.ts`, `AuthContext.tsx`, `checkout/page.tsx`, `OrderDetailsClient.tsx`, `MobileBottomNav.tsx`, `technician/login/page.tsx`, `admin/layout.tsx`, `ops/page.tsx`, `ACProductCard.tsx`, `technicians/[id]/page.tsx`?**
  _High betweenness centrality (0.215) - this node is a cross-community bridge._
- **Should `ApplianceDetail.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06169772256728778 - nodes in this community are weakly interconnected._
- **Why does `useAuth()` connect `useAuth` to `bookings/[id]/page.tsx`, `ApplianceDetail.tsx`, `my-bookings/page.tsx`, `SparePartsEnquiryForm.tsx`, `LoginPageClient.tsx`, `BookingForm.tsx`, `settlements/[id]/page.tsx`, `ShopMaintenanceGate.tsx`, `Navbar`, `ShopNavbar.tsx`, `app/orders/page.tsx`, `admin/page.tsx`, `AdminOrdersList.tsx`, `offers/page.tsx`, `ShopNavbar`, `cart/page.tsx`, `ShopSearchDialog.tsx`, `ShopPartHelpForm.tsx`, `appliance-mappings/page.tsx`, `LeadFormModal.tsx`, `AuthContext.tsx`, `checkout/page.tsx`, `OrderDetailsClient.tsx`, `feedback/page.tsx`, `admin/layout.tsx`, `ops/page.tsx`, `technicians/[id]/page.tsx`?**
  _High betweenness centrality (0.133) - this node is a cross-community bridge._
- **Should `SparePartsPage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06862745098039216 - nodes in this community are weakly interconnected._
- **Should `my-bookings/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05822784810126582 - nodes in this community are weakly interconnected._