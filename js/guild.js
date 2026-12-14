'use strict';

const elGuildInfo = document.getElementById('GuildInformationContainer');

if (elGuildInfo) {

	// This is a guild detail page. Example:
	// https://www.tibia.com/community/?subtopic=guilds&page=view&world=Wintera&GuildName=Forward&onlyshowonline=0
	// https://www.tibia.com/community/?subtopic=guilds&page=view&world=Wintera&GuildName=Gospel+Sounds&onlyshowonline=0

	// Link to guildhall detail pages.
	const regex = /(?:^|>\n)The guild was founded on ([a-zA-Z]+) on/;
	const worldName = elGuildInfo.innerHTML.match(regex)[1];
	elGuildInfo.innerHTML = elGuildInfo.innerHTML.replace(
		/<br>\nTheir home on ([a-zA-Z]+) is ([^.]+)\./,
		function(match, worldName, building) {
			return strip`<a href="${ ORIGIN }/community/?subtopic=houses
				&amp;page=view&amp;world=${ worldName }
				&amp;${ getBuildingParams(building, '&amp;') }">
				${ match }</a>`;
		}
	);

	// Make the “show online” / “show all” button perform a clean GET.
	each(
		document.querySelectorAll(
			'form[action="https://www.tibia.com/community/?subtopic=guilds"]'
		),
		function(form) {
			const button = form.querySelector('input[name^="Show"]');
			if (button) {
				form.innerHTML = strip`
					<a href="${ ORIGIN }/community/?subtopic=guilds&page=view
					${ (form.order.value ? '&order=' + encode(form.order.value) : '') }
					&world=${ worldName }
					&GuildName=${ encode(form.GuildName.value) }
					&onlyshowonline=${ encode(form.onlyshowonline.value || '0') }">
						${ button.alt }
					</a>`;
			}
		}
	);

// Add sorting to guild member table columns.
	const elOnlineStatus = document.querySelector('.onlinestatus');

	if (elOnlineStatus) {
		const elTable = elOnlineStatus.closest('table');
		const elHeader = elTable.querySelector('tr.LabelH');
		const elMemberBody = elOnlineStatus.closest('tbody') || elTable;

		const months = new Map([
			['Jan', 0],
			['Feb', 1],
			['Mar', 2],
			['Apr', 3],
			['May', 4],
			['Jun', 5],
			['Jul', 6],
			['Aug', 7],
			['Sep', 8],
			['Oct', 9],
			['Nov', 10],
			['Dec', 11],
		]);

		const TIBIA_STATIC = 'https://static.tibia.com/images/global';

		const getDateValue = function(value) {
			const parts = value.trim().split(/\s+/);

			return Date.UTC(
				Number(parts[2]),
				months.get(parts[0]),
				Number(parts[1])
			);
		};

		const getSortValue = function(row, column) {
			const cell = row.cells[column];

			if (column === 1) {
				return cell.textContent.trim();
			}

			if (column === 4) {
				return getDateValue(cell.textContent);
			}

			return cell.textContent.trim().toLowerCase();
		};

		[
			{ column: 1, order: 'name' },
			{ column: 4, order: 'date' },
			{ column: 5, order: 'status' }
		].forEach(function(config) {
			let ascending = true;
			const header = elHeader.cells[config.column];

			const link = document.createElement('a');
			link.href = '#';
			link.textContent = 'sort';

			const small = document.createElement('small');
			small.style.fontWeight = 'normal';
			small.append('[', link, ']');

			const arrow = document.createElement('img');
			arrow.className = 'sortarrow custom-sortarrow';
			arrow.src = `${ TIBIA_STATIC }/general/blank.gif`;
			arrow.style.maxWidth = '2540px';

			header.append('\u00a0\u00a0', small, ' ', arrow);

			link.addEventListener('click', function(event) {
				event.preventDefault();

				const rows = Array.from(
					elMemberBody.querySelectorAll('tr')
				).filter(function(row) {
					return row.cells.length === 6
						&& row.querySelector('.onlinestatus');
				});

				const collator = new Intl.Collator(
					undefined,
					{ sensitivity: 'base', numeric: true }
				);

				rows.sort(function(a, b) {
					const valueA = getSortValue(a, config.column);
					const valueB = getSortValue(b, config.column);

					let result;

					if (config.order === 'name') {
						result = collator.compare(valueA, valueB);
					} else if (config.order === 'status') {
						const statusA = valueA === 'online' ? 0 : 1;
						const statusB = valueB === 'online' ? 0 : 1;
						result = statusA - statusB;
					} else {
						result = valueA - valueB;
					}

					return ascending ? result : -result;
				});

				rows.forEach(function(row) {
					elMemberBody.appendChild(row);
				});

				// Reset all sorting arrows.
				elHeader.querySelectorAll('.custom-sortarrow').forEach(
					function(arrow) {
						arrow.src = `${ TIBIA_STATIC }/general/blank.gif`;
					}
				);

				// Update the current sorting arrow.
				arrow.src = `${ TIBIA_STATIC }/content/order_${ ascending ? 'asc' : 'desc' }.gif`;

				ascending = !ascending;
			});
		});
	}

	// Normalize the URL in the address bar.
	const elGuildName = document.querySelector('#guilds .BoxContent h1');
	const guildName = elGuildName.textContent;
	const queryString = strip`?subtopic=guilds
		&page=view
		&world=${ worldName }
		&GuildName=${ guildName }
		&onlyshowonline=0`;
	if (!location.search.includes('&world=')) {
		history.replaceState({}, guildName, queryString);
	}

} else {

	const elWorldName = document.querySelectorAll('.text')[1];
	if (elWorldName && elWorldName.textContent.includes('Active Guilds on')) {
		// This is a “guilds in world” page. Example:
		// https://www.tibia.com/community/?subtopic=guilds&world=Wintera
		const worldName = elWorldName.textContent.match(/[A-Za-z]+$/)[0];
		const queryString = `?subtopic=guilds&world=${ worldName }`;
		if (!location.search.includes(queryString)) {
			history.replaceState({}, `Guilds in ${ worldName }`, queryString);
		}
	}

}
